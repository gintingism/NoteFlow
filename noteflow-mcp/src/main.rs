use std::collections::HashMap;
use std::path::PathBuf;

use anyhow::{Context, Result};
use serde_json::{json, Value};
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::SqlitePool;
use tokio::io::{self, AsyncBufReadExt, AsyncWriteExt, BufReader};

const PROTOCOL_VERSION: &str = "2024-11-05";

fn resolve_db_path() -> Result<PathBuf> {
    let args: Vec<String> = std::env::args().collect();
    if let Some(pos) = args.iter().position(|a| a == "--db") {
        if let Some(path) = args.get(pos + 1) {
            return Ok(PathBuf::from(path));
        }
    }
    if let Ok(env_path) = std::env::var("NOTEFLOW_DB_PATH") {
        if !env_path.trim().is_empty() {
            return Ok(PathBuf::from(env_path));
        }
    }

    let data_dir = dirs::data_dir().context("Could not resolve OS app data directory")?;
    Ok(data_dir.join("com.noteflow.app").join("meeting_minutes.db"))
}

fn to_fts_query(raw: &str) -> String {
    let mut tokens: Vec<String> = raw
        .split_whitespace()
        .filter(|t| t.chars().any(char::is_alphanumeric))
        .map(|t| format!("\"{}\"", t.replace('"', "\"\"")))
        .collect();
    if let Some(last) = tokens.last_mut() {
        last.push('*');
    }
    tokens.join(" ")
}

fn tools_schema() -> Value {
    json!({
        "tools": [
            {
                "name": "list_meetings",
                "description": "List recent local NoteFlow meetings ordered by newest updated date.",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "limit": {
                            "type": "integer",
                            "description": "Maximum number of meetings to return (1-100, default 20).",
                            "default": 20
                        }
                    }
                }
            },
            {
                "name": "search_transcripts",
                "description": "Full-text search across all local NoteFlow meeting transcripts and summaries (SQLite FTS5).",
                "inputSchema": {
                    "type": "object",
                    "required": ["query"],
                    "properties": {
                        "query": {
                            "type": "string",
                            "description": "Keywords to search for across meetings."
                        },
                        "limit": {
                            "type": "integer",
                            "description": "Maximum number of matching meetings (1-50, default 20).",
                            "default": 20
                        }
                    }
                }
            },
            {
                "name": "get_meeting",
                "description": "Fetch full metadata, summary (if generated), and transcript lines for a single meeting ID.",
                "inputSchema": {
                    "type": "object",
                    "required": ["meeting_id"],
                    "properties": {
                        "meeting_id": {
                            "type": "string",
                            "description": "Meeting ID returned by list_meetings or search_transcripts."
                        }
                    }
                }
            }
        ]
    })
}

async fn call_tool(pool: &SqlitePool, name: &str, args: &Value) -> Result<Value> {
    match name {
        "list_meetings" => {
            let limit = args
                .get("limit")
                .and_then(|v| v.as_i64())
                .unwrap_or(20)
                .clamp(1, 100);
            let rows: Vec<(String, String, String, String)> = sqlx::query_as(
                "SELECT id, title, created_at, updated_at FROM meetings ORDER BY updated_at DESC LIMIT ?",
            )
            .bind(limit)
            .fetch_all(pool)
            .await?;

            let meetings: Vec<Value> = rows
                .into_iter()
                .map(|(id, title, created_at, updated_at)| {
                    json!({
                        "id": id,
                        "title": title,
                        "created_at": created_at,
                        "updated_at": updated_at
                    })
                })
                .collect();

            Ok(json!({ "meetings": meetings }))
        }
        "search_transcripts" => {
            let query = args
                .get("query")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            let limit = args
                .get("limit")
                .and_then(|v| v.as_i64())
                .unwrap_or(20)
                .clamp(1, 50);
            let fts_query = to_fts_query(query);
            if fts_query.is_empty() {
                return Ok(json!({ "results": [] }));
            }

            let rows: Vec<(String, String, String, String, String)> = sqlx::query_as(
                r#"
                WITH hits AS (
                    SELECT meeting_id, kind, ts,
                           bm25(search_index) AS rank,
                           snippet(search_index, 0, '', '', '…', 16) AS ctx
                    FROM search_index
                    WHERE search_index MATCH ?
                ),
                ranked AS (
                    SELECT *, ROW_NUMBER() OVER (PARTITION BY meeting_id ORDER BY rank) AS rn
                    FROM hits
                )
                SELECT r.meeting_id, m.title, r.ctx, r.ts, r.kind
                FROM ranked r
                JOIN meetings m ON m.id = r.meeting_id
                WHERE r.rn = 1
                ORDER BY r.rank
                LIMIT ?
                "#,
            )
            .bind(&fts_query)
            .bind(limit)
            .fetch_all(pool)
            .await?;

            let results: Vec<Value> = rows
                .into_iter()
                .map(|(id, title, snippet, timestamp, kind)| {
                    json!({
                        "meeting_id": id,
                        "title": title,
                        "kind": kind,
                        "timestamp": timestamp,
                        "snippet": snippet
                    })
                })
                .collect();

            Ok(json!({ "results": results }))
        }
        "get_meeting" => {
            let meeting_id = args
                .get("meeting_id")
                .and_then(|v| v.as_str())
                .context("Missing required string parameter 'meeting_id'")?;

            let meeting: Option<(String, String, String, String)> = sqlx::query_as(
                "SELECT id, title, created_at, updated_at FROM meetings WHERE id = ?",
            )
            .bind(meeting_id)
            .fetch_optional(pool)
            .await?;

            let Some((id, title, created_at, updated_at)) = meeting else {
                anyhow::bail!("Meeting not found: {meeting_id}");
            };

            let summary_row: Option<(Option<String>,)> = sqlx::query_as(
                "SELECT result FROM summary_processes WHERE meeting_id = ?",
            )
            .bind(meeting_id)
            .fetch_optional(pool)
            .await?;

            let summary = summary_row
                .and_then(|(r,)| r)
                .and_then(|raw| serde_json::from_str::<Value>(&raw).ok());

            let speaker_rows: Vec<(String, String)> = sqlx::query_as(
                "SELECT speaker, name FROM speaker_names WHERE meeting_id = ?",
            )
            .bind(meeting_id)
            .fetch_all(pool)
            .await
            .unwrap_or_default();
            let speaker_map: HashMap<String, String> = speaker_rows.into_iter().collect();

            let transcript_rows: Vec<(String, String, Option<String>)> = sqlx::query_as(
                "SELECT timestamp, transcript, speaker FROM transcripts WHERE meeting_id = ? ORDER BY COALESCE(audio_start_time, 0), rowid",
            )
            .bind(meeting_id)
            .fetch_all(pool)
            .await?;

            let transcript: Vec<Value> = transcript_rows
                .into_iter()
                .map(|(timestamp, text, speaker)| {
                    let display_speaker = speaker.map(|id| {
                        speaker_map.get(&id).cloned().unwrap_or(id)
                    });
                    json!({
                        "timestamp": timestamp,
                        "speaker": display_speaker,
                        "text": text
                    })
                })
                .collect();

            Ok(json!({
                "id": id,
                "title": title,
                "created_at": created_at,
                "updated_at": updated_at,
                "summary": summary,
                "transcript": transcript
            }))
        }
        _ => anyhow::bail!("Unknown tool: {name}"),
    }
}

async fn write_message(stdout: &mut io::Stdout, msg: &Value) -> Result<()> {
    let line = serde_json::to_string(msg)?;
    stdout.write_all(line.as_bytes()).await?;
    stdout.write_all(b"\n").await?;
    stdout.flush().await?;
    Ok(())
}

#[tokio::main]
async fn main() -> Result<()> {
    let db_path = resolve_db_path()?;
    if !db_path.exists() {
        eprintln!(
            "noteflow-mcp: database not found at {}. Pass --db <path> or set NOTEFLOW_DB_PATH.",
            db_path.display()
        );
        std::process::exit(1);
    }

    let options = SqliteConnectOptions::new()
        .filename(&db_path)
        .read_only(true);
    let pool = SqlitePoolOptions::new()
        .max_connections(2)
        .connect_with(options)
        .await
        .with_context(|| format!("Failed to open NoteFlow DB read-only at {}", db_path.display()))?;

    let stdin = BufReader::new(io::stdin());
    let mut lines = stdin.lines();
    let mut stdout = io::stdout();

    while let Some(line) = lines.next_line().await? {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let req: Value = match serde_json::from_str(trimmed) {
            Ok(v) => v,
            Err(e) => {
                let err = json!({
                    "jsonrpc": "2.0",
                    "id": Value::Null,
                    "error": { "code": -32700, "message": format!("Parse error: {e}") }
                });
                write_message(&mut stdout, &err).await?;
                continue;
            }
        };

        let id = req.get("id").cloned();
        let method = req.get("method").and_then(|v| v.as_str()).unwrap_or("");
        let params = req.get("params").cloned().unwrap_or(json!({}));

        // Notifications carry no `id` and expect no reply.
        let Some(req_id) = id else {
            continue;
        };

        let response = match method {
            "initialize" => json!({
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": PROTOCOL_VERSION,
                    "capabilities": { "tools": {} },
                    "serverInfo": {
                        "name": "noteflow-mcp",
                        "version": env!("CARGO_PKG_VERSION")
                    }
                }
            }),
            "ping" => json!({ "jsonrpc": "2.0", "id": req_id, "result": {} }),
            "tools/list" => json!({
                "jsonrpc": "2.0",
                "id": req_id,
                "result": tools_schema()
            }),
            "tools/call" => {
                let tool_name = params.get("name").and_then(|v| v.as_str()).unwrap_or("");
                let arguments = params.get("arguments").cloned().unwrap_or(json!({}));
                match call_tool(&pool, tool_name, &arguments).await {
                    Ok(payload) => json!({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "result": {
                            "content": [{
                                "type": "text",
                                "text": serde_json::to_string_pretty(&payload)?
                            }],
                            "isError": false
                        }
                    }),
                    Err(e) => json!({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "result": {
                            "content": [{
                                "type": "text",
                                "text": e.to_string()
                            }],
                            "isError": true
                        }
                    }),
                }
            }
            _ => json!({
                "jsonrpc": "2.0",
                "id": req_id,
                "error": { "code": -32601, "message": format!("Method not found: {method}") }
            }),
        };

        write_message(&mut stdout, &response).await?;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::to_fts_query;

    #[test]
    fn fts_query_matches_main_app_rules() {
        assert_eq!(to_fts_query("coreml drop"), r#""coreml" "drop"*"#);
        assert_eq!(to_fts_query("coreml -"), r#""coreml"*"#);
        assert_eq!(to_fts_query(r#"say "hi""#), r#""say" """hi"""*"#);
        assert_eq!(to_fts_query(" - : ( "), "");
    }
}
