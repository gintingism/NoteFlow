use std::collections::HashMap;
use std::path::PathBuf;

use anyhow::{Context, Result};
use serde_json::{json, Value};
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::SqlitePool;
use tokio::io::{self, AsyncBufReadExt, AsyncWriteExt, BufReader};

const PROTOCOL_VERSION: &str = "2024-11-05";

struct Config {
    db_path: PathBuf,
    allow_write: bool,
}

fn parse_config(args: &[String]) -> Result<Config> {
    let allow_write = args.iter().any(|a| a == "--allow-write");
    let db_path = if let Some(pos) = args.iter().position(|a| a == "--db") {
        let p = args
            .get(pos + 1)
            .context("Expected database path after --db")?;
        PathBuf::from(p)
    } else if let Ok(env_path) = std::env::var("NOTEFLOW_DB_PATH") {
        if !env_path.trim().is_empty() {
            PathBuf::from(env_path)
        } else {
            default_db_path()?
        }
    } else {
        default_db_path()?
    };

    Ok(Config {
        db_path,
        allow_write,
    })
}

fn default_db_path() -> Result<PathBuf> {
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

fn yaml_escape(value: &str) -> String {
    value
        .replace('\\', "\\\\")
        .replace('"', "\\\"")
        .replace(['\r', '\n'], " ")
}

/// Convert stored summary JSON (BlockNote, markdown wrapper, or legacy sections) to plain Markdown.
fn summary_to_markdown(summary: &Value) -> String {
    if let Some(md) = summary.get("markdown").and_then(|v| v.as_str()) {
        if !md.trim().is_empty() {
            return md.trim().to_string();
        }
    }

    let mut out = Vec::new();
    if let Some(sections) = summary
        .get("MeetingNotes")
        .and_then(|n| n.get("sections"))
        .and_then(|s| s.as_array())
    {
        for section in sections {
            if let Some(title) = section.get("title").and_then(|v| v.as_str()) {
                out.push(format!("## {title}"));
            }
            if let Some(blocks) = section.get("blocks").and_then(|v| v.as_array()) {
                for b in blocks {
                    if let Some(c) = b.get("content").and_then(|v| v.as_str()) {
                        out.push(format!("- {c}"));
                    }
                }
            }
            out.push(String::new());
        }
        return out.join("\n").trim().to_string();
    }

    if let Some(map) = summary.as_object() {
        for (k, section) in map {
            if let Some(blocks) = section.get("blocks").and_then(|v| v.as_array()) {
                let title = section
                    .get("title")
                    .and_then(|v| v.as_str())
                    .unwrap_or(k.as_str());
                out.push(format!("## {title}"));
                for b in blocks {
                    if let Some(c) = b.get("content").and_then(|v| v.as_str()) {
                        out.push(format!("- {c}"));
                    }
                }
                out.push(String::new());
            }
        }
    }

    out.join("\n").trim().to_string()
}

/// Extract action items and checkbox tasks from a meeting summary JSON value.
fn extract_action_items(summary: &Value) -> Vec<String> {
    let mut items = Vec::new();
    let md = summary_to_markdown(summary);
    let mut in_action_section = false;

    for line in md.lines() {
        let trimmed = line.trim();
        let lower = trimmed.to_lowercase();

        if trimmed.starts_with('#') {
            in_action_section = lower.contains("action")
                || lower.contains("task")
                || lower.contains("todo")
                || lower.contains("to-do")
                || lower.contains("next step")
                || lower.contains("tindak lanjut");
            continue;
        }

        if let Some(rest) = trimmed
            .strip_prefix("- [ ] ")
            .or_else(|| trimmed.strip_prefix("* [ ] "))
        {
            items.push(rest.trim().to_string());
        } else if in_action_section {
            if let Some(rest) = trimmed
                .strip_prefix("- ")
                .or_else(|| trimmed.strip_prefix("* "))
            {
                if !rest.trim().is_empty() {
                    items.push(rest.trim().to_string());
                }
            }
        }
    }

    items
}

fn format_meeting_markdown(
    title: &str,
    created_at: &str,
    summary: Option<&Value>,
    transcript: &[(String, Option<String>, String)],
) -> String {
    let mut speakers = Vec::new();
    for (_, sp, _) in transcript {
        if let Some(name) = sp {
            if !name.is_empty() && !speakers.contains(name) {
                speakers.push(name.clone());
            }
        }
    }

    let mut lines = vec![
        "---".to_string(),
        format!("title: \"{}\"", yaml_escape(title)),
        format!("date: \"{}\"", yaml_escape(created_at)),
        "source: NoteFlow".to_string(),
    ];
    if !speakers.is_empty() {
        let formatted = speakers
            .iter()
            .map(|s| format!("\"{}\"", yaml_escape(s)))
            .collect::<Vec<_>>()
            .join(", ");
        lines.push(format!("speakers: [{formatted}]"));
    }
    lines.push("---".to_string());
    lines.push(String::new());
    lines.push(format!("# {title}"));
    lines.push(String::new());

    if let Some(sum) = summary {
        let md = summary_to_markdown(sum);
        if !md.is_empty() {
            lines.push(md);
            lines.push(String::new());
        }
    }

    if !transcript.is_empty() {
        lines.push("## Transcript".to_string());
        lines.push(String::new());
        for (ts, sp, text) in transcript {
            if let Some(name) = sp {
                lines.push(format!("- **[{ts}] {name}:** {text}"));
            } else {
                lines.push(format!("- **[{ts}]** {text}"));
            }
        }
        lines.push(String::new());
    }

    lines.join("\n")
}

fn parse_resource_uri(uri: &str) -> Option<Option<&str>> {
    if uri == "noteflow://meetings" {
        return Some(None);
    }
    uri.strip_prefix("noteflow://meetings/")
        .filter(|id| !id.is_empty() && !id.contains('/'))
        .map(Some)
}

fn tools_schema(allow_write: bool) -> Value {
    let mut tools = vec![
        json!({
            "name": "list_meetings",
            "description": "List recent local NoteFlow meetings ordered by newest updated date.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "limit": {
                        "type": "integer",
                        "description": "Maximum number of meetings to return (1-100, default 20).",
                        "default": 20
                    },
                    "since": {
                        "type": "string",
                        "description": "Optional ISO date/timestamp filter (returns meetings updated on or after this timestamp)."
                    },
                    "title_contains": {
                        "type": "string",
                        "description": "Optional case-insensitive substring filter on meeting title."
                    }
                }
            }
        }),
        json!({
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
                    },
                    "kind": {
                        "type": "string",
                        "enum": ["transcript", "summary"],
                        "description": "Optional filter to search only transcripts or only summaries."
                    }
                }
            }
        }),
        json!({
            "name": "get_meeting",
            "description": "Fetch metadata, mapped speaker names, summary, and optionally transcript lines for one meeting ID.",
            "inputSchema": {
                "type": "object",
                "required": ["meeting_id"],
                "properties": {
                    "meeting_id": {
                        "type": "string",
                        "description": "Meeting ID returned by list_meetings or search_transcripts."
                    },
                    "include_transcript": {
                        "type": "boolean",
                        "description": "Set false to return only metadata and summary (saves context window).",
                        "default": true
                    },
                    "max_segments": {
                        "type": "integer",
                        "description": "Maximum transcript segments to include (1-2000, default 500).",
                        "default": 500
                    }
                }
            }
        }),
        json!({
            "name": "get_action_items",
            "description": "Extract action items, next steps, and unchecked tasks from one meeting or recent meetings.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "meeting_id": {
                        "type": "string",
                        "description": "Optional single meeting ID. Omit to scan recent meetings."
                    },
                    "limit": {
                        "type": "integer",
                        "description": "When meeting_id is omitted, number of recent meetings to scan (1-50, default 10).",
                        "default": 10
                    }
                }
            }
        }),
        json!({
            "name": "export_meeting_markdown",
            "description": "Export a meeting as Obsidian-ready Markdown with YAML frontmatter, summary, and speaker-labelled transcript.",
            "inputSchema": {
                "type": "object",
                "required": ["meeting_id"],
                "properties": {
                    "meeting_id": {
                        "type": "string",
                        "description": "Meeting ID to export."
                    }
                }
            }
        }),
        json!({
            "name": "get_meeting_stats",
            "description": "Return high-level statistics of the local NoteFlow database (meeting count, segment count, summaries, date range).",
            "inputSchema": {
                "type": "object",
                "properties": {}
            }
        }),
    ];

    if allow_write {
        tools.push(json!({
            "name": "update_meeting_title",
            "description": "Update a meeting's title (requires --allow-write).",
            "inputSchema": {
                "type": "object",
                "required": ["meeting_id", "title"],
                "properties": {
                    "meeting_id": { "type": "string" },
                    "title": { "type": "string" }
                }
            }
        }));
        tools.push(json!({
            "name": "rename_speaker",
            "description": "Map a speaker ID (e.g. SPEAKER_00) to a person's name for a meeting (requires --allow-write).",
            "inputSchema": {
                "type": "object",
                "required": ["meeting_id", "speaker_id", "name"],
                "properties": {
                    "meeting_id": { "type": "string" },
                    "speaker_id": { "type": "string" },
                    "name": { "type": "string" }
                }
            }
        }));
    }

    json!({ "tools": tools })
}

async fn fetch_speaker_map(pool: &SqlitePool, meeting_id: &str) -> HashMap<String, String> {
    sqlx::query_as::<_, (String, String)>(
        "SELECT speaker, name FROM speaker_names WHERE meeting_id = ?",
    )
    .bind(meeting_id)
    .fetch_all(pool)
    .await
    .unwrap_or_default()
    .into_iter()
    .collect()
}

async fn fetch_summary_json(pool: &SqlitePool, meeting_id: &str) -> Option<Value> {
    let row: Option<(Option<String>,)> =
        sqlx::query_as("SELECT result FROM summary_processes WHERE meeting_id = ?")
            .bind(meeting_id)
            .fetch_optional(pool)
            .await
            .ok()
            .flatten();

    row.and_then(|(r,)| r)
        .and_then(|raw| serde_json::from_str::<Value>(&raw).ok())
}

async fn fetch_meeting_bundle(
    pool: &SqlitePool,
    meeting_id: &str,
    include_transcript: bool,
    max_segments: i64,
) -> Result<(String, String, String, Option<Value>, Vec<(String, Option<String>, String)>)> {
    let meeting: Option<(String, String, String, String)> = sqlx::query_as(
        "SELECT id, title, created_at, updated_at FROM meetings WHERE id = ?",
    )
    .bind(meeting_id)
    .fetch_optional(pool)
    .await?;

    let Some((_, title, created_at, updated_at)) = meeting else {
        anyhow::bail!("Meeting not found: {meeting_id}");
    };

    let summary = fetch_summary_json(pool, meeting_id).await;
    let transcript = if include_transcript {
        let speaker_map = fetch_speaker_map(pool, meeting_id).await;
        let rows: Vec<(String, String, Option<String>)> = sqlx::query_as(
            "SELECT timestamp, transcript, speaker FROM transcripts WHERE meeting_id = ? ORDER BY COALESCE(audio_start_time, 0), rowid LIMIT ?",
        )
        .bind(meeting_id)
        .bind(max_segments)
        .fetch_all(pool)
        .await?;

        rows.into_iter()
            .map(|(ts, text, sp)| {
                let mapped = sp.map(|id| speaker_map.get(&id).cloned().unwrap_or(id));
                (ts, mapped, text)
            })
            .collect()
    } else {
        Vec::new()
    };

    Ok((title, created_at, updated_at, summary, transcript))
}

async fn call_tool(pool: &SqlitePool, allow_write: bool, name: &str, args: &Value) -> Result<Value> {
    match name {
        "list_meetings" => {
            let limit = args
                .get("limit")
                .and_then(|v| v.as_i64())
                .unwrap_or(20)
                .clamp(1, 100);
            let since = args.get("since").and_then(|v| v.as_str()).map(str::trim);
            let title_contains = args
                .get("title_contains")
                .and_then(|v| v.as_str())
                .map(|s| s.trim().to_lowercase());

            let rows: Vec<(String, String, String, String)> = sqlx::query_as(
                "SELECT id, title, created_at, updated_at FROM meetings ORDER BY updated_at DESC LIMIT ?",
            )
            .bind(limit.max(if since.is_some() || title_contains.is_some() { 100 } else { limit }))
            .fetch_all(pool)
            .await?;

            let meetings: Vec<Value> = rows
                .into_iter()
                .filter(|(_, title, _, updated_at)| {
                    let ok_since = match since {
                        Some(s) if !s.is_empty() => updated_at.as_str() >= s,
                        _ => true,
                    };
                    let ok_title = match title_contains.as_deref() {
                        Some(q) if !q.is_empty() => title.to_lowercase().contains(q),
                        _ => true,
                    };
                    ok_since && ok_title
                })
                .take(limit as usize)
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
            let query = args.get("query").and_then(|v| v.as_str()).unwrap_or("");
            let limit = args
                .get("limit")
                .and_then(|v| v.as_i64())
                .unwrap_or(20)
                .clamp(1, 50);
            let kind_filter = args
                .get("kind")
                .and_then(|v| v.as_str())
                .filter(|k| matches!(*k, "transcript" | "summary"));
            let fts_query = to_fts_query(query);
            if fts_query.is_empty() {
                return Ok(json!({ "results": [] }));
            }

            let rows: Vec<(String, String, String, String, String)> = match kind_filter {
                Some(kind) => {
                    sqlx::query_as(
                        r#"
                        WITH hits AS (
                            SELECT meeting_id, kind, ts,
                                   bm25(search_index) AS rank,
                                   snippet(search_index, 0, '', '', '…', 16) AS ctx
                            FROM search_index
                            WHERE search_index MATCH ? AND kind = ?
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
                    .bind(kind)
                    .bind(limit)
                    .fetch_all(pool)
                    .await?
                }
                None => {
                    sqlx::query_as(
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
                    .await?
                }
            };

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
            let include_transcript = args
                .get("include_transcript")
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            let max_segments = args
                .get("max_segments")
                .and_then(|v| v.as_i64())
                .unwrap_or(500)
                .clamp(1, 2000);

            let (title, created_at, updated_at, summary, transcript) =
                fetch_meeting_bundle(pool, meeting_id, include_transcript, max_segments).await?;

            let transcript_json: Vec<Value> = transcript
                .into_iter()
                .map(|(timestamp, speaker, text)| {
                    json!({
                        "timestamp": timestamp,
                        "speaker": speaker,
                        "text": text
                    })
                })
                .collect();

            Ok(json!({
                "id": meeting_id,
                "title": title,
                "created_at": created_at,
                "updated_at": updated_at,
                "summary": summary,
                "transcript": transcript_json
            }))
        }
        "get_action_items" => {
            let meeting_ids: Vec<(String, String, String)> =
                if let Some(id) = args.get("meeting_id").and_then(|v| v.as_str()) {
                    let row: Option<(String, String, String)> = sqlx::query_as(
                        "SELECT id, title, updated_at FROM meetings WHERE id = ?",
                    )
                    .bind(id)
                    .fetch_optional(pool)
                    .await?;
                    row.into_iter().collect()
                } else {
                    let limit = args
                        .get("limit")
                        .and_then(|v| v.as_i64())
                        .unwrap_or(10)
                        .clamp(1, 50);
                    sqlx::query_as(
                        "SELECT id, title, updated_at FROM meetings ORDER BY updated_at DESC LIMIT ?",
                    )
                    .bind(limit)
                    .fetch_all(pool)
                    .await?
                };

            let mut results = Vec::new();
            for (id, title, updated_at) in meeting_ids {
                if let Some(summary) = fetch_summary_json(pool, &id).await {
                    let items = extract_action_items(&summary);
                    if !items.is_empty() {
                        results.push(json!({
                            "meeting_id": id,
                            "title": title,
                            "updated_at": updated_at,
                            "action_items": items
                        }));
                    }
                }
            }

            Ok(json!({ "meetings": results }))
        }
        "export_meeting_markdown" => {
            let meeting_id = args
                .get("meeting_id")
                .and_then(|v| v.as_str())
                .context("Missing required string parameter 'meeting_id'")?;
            let (title, created_at, _, summary, transcript) =
                fetch_meeting_bundle(pool, meeting_id, true, 5000).await?;
            let md = format_meeting_markdown(&title, &created_at, summary.as_ref(), &transcript);
            Ok(json!({
                "meeting_id": meeting_id,
                "title": title,
                "markdown": md
            }))
        }
        "get_meeting_stats" => {
            let (meetings_count,): (i64,) = sqlx::query_as("SELECT COUNT(*) FROM meetings")
                .fetch_one(pool)
                .await?;
            let (transcript_count,): (i64,) = sqlx::query_as("SELECT COUNT(*) FROM transcripts")
                .fetch_one(pool)
                .await?;
            let (summary_count,): (i64,) = sqlx::query_as(
                "SELECT COUNT(*) FROM summary_processes WHERE result IS NOT NULL",
            )
            .fetch_one(pool)
            .await?;
            let (earliest, latest): (Option<String>, Option<String>) =
                sqlx::query_as("SELECT MIN(created_at), MAX(updated_at) FROM meetings")
                    .fetch_one(pool)
                    .await?;
            let speaker_count: i64 = sqlx::query_as::<_, (i64,)>(
                "SELECT COUNT(DISTINCT name) FROM speaker_names",
            )
            .fetch_one(pool)
            .await
            .map(|(c,)| c)
            .unwrap_or(0);

            Ok(json!({
                "meetings": meetings_count,
                "transcript_segments": transcript_count,
                "summaries": summary_count,
                "named_speakers": speaker_count,
                "earliest_meeting": earliest,
                "latest_update": latest,
                "mode": if allow_write { "read-write" } else { "read-only" }
            }))
        }
        "update_meeting_title" => {
            if !allow_write {
                anyhow::bail!("Write tool disabled. Restart noteflow-mcp with --allow-write.");
            }
            let meeting_id = args
                .get("meeting_id")
                .and_then(|v| v.as_str())
                .context("Missing required string parameter 'meeting_id'")?;
            let title = args
                .get("title")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .context("Title cannot be empty")?;

            let result = sqlx::query(
                "UPDATE meetings SET title = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?",
            )
            .bind(title)
            .bind(meeting_id)
            .execute(pool)
            .await?;

            if result.rows_affected() == 0 {
                anyhow::bail!("Meeting not found: {meeting_id}");
            }
            Ok(json!({ "updated": true, "meeting_id": meeting_id, "title": title }))
        }
        "rename_speaker" => {
            if !allow_write {
                anyhow::bail!("Write tool disabled. Restart noteflow-mcp with --allow-write.");
            }
            let meeting_id = args
                .get("meeting_id")
                .and_then(|v| v.as_str())
                .context("Missing required string parameter 'meeting_id'")?;
            let speaker_id = args
                .get("speaker_id")
                .and_then(|v| v.as_str())
                .context("Missing required string parameter 'speaker_id'")?;
            let name = args
                .get("name")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .context("Missing required string parameter 'name'")?;

            if name.is_empty() {
                sqlx::query("DELETE FROM speaker_names WHERE meeting_id = ? AND speaker = ?")
                    .bind(meeting_id)
                    .bind(speaker_id)
                    .execute(pool)
                    .await?;
            } else {
                sqlx::query(
                    "INSERT INTO speaker_names (meeting_id, speaker, name) VALUES (?, ?, ?)
                     ON CONFLICT (meeting_id, speaker) DO UPDATE SET name = excluded.name",
                )
                .bind(meeting_id)
                .bind(speaker_id)
                .bind(name)
                .execute(pool)
                .await?;
            }
            Ok(json!({
                "updated": true,
                "meeting_id": meeting_id,
                "speaker_id": speaker_id,
                "name": name
            }))
        }
        _ => anyhow::bail!("Unknown tool: {name}"),
    }
}

async fn list_resources(pool: &SqlitePool) -> Result<Value> {
    let rows: Vec<(String, String)> =
        sqlx::query_as("SELECT id, title FROM meetings ORDER BY updated_at DESC LIMIT 25")
            .fetch_all(pool)
            .await?;

    let mut resources = vec![json!({
        "uri": "noteflow://meetings",
        "name": "Recent Meetings Index",
        "mimeType": "application/json"
    })];
    for (id, title) in rows {
        resources.push(json!({
            "uri": format!("noteflow://meetings/{id}"),
            "name": title,
            "mimeType": "text/markdown"
        }));
    }
    Ok(json!({ "resources": resources }))
}

async fn read_resource(pool: &SqlitePool, uri: &str) -> Result<Value> {
    let Some(parsed) = parse_resource_uri(uri) else {
        anyhow::bail!("Unknown resource URI: {uri}");
    };

    match parsed {
        None => {
            let rows: Vec<(String, String, String, String)> = sqlx::query_as(
                "SELECT id, title, created_at, updated_at FROM meetings ORDER BY updated_at DESC LIMIT 50",
            )
            .fetch_all(pool)
            .await?;
            let list: Vec<Value> = rows
                .into_iter()
                .map(|(id, title, created_at, updated_at)| {
                    json!({ "id": id, "title": title, "created_at": created_at, "updated_at": updated_at })
                })
                .collect();
            Ok(json!({
                "contents": [{
                    "uri": uri,
                    "mimeType": "application/json",
                    "text": serde_json::to_string_pretty(&list)?
                }]
            }))
        }
        Some(meeting_id) => {
            let (title, created_at, _, summary, transcript) =
                fetch_meeting_bundle(pool, meeting_id, true, 5000).await?;
            let md = format_meeting_markdown(&title, &created_at, summary.as_ref(), &transcript);
            Ok(json!({
                "contents": [{
                    "uri": uri,
                    "mimeType": "text/markdown",
                    "text": md
                }]
            }))
        }
    }
}

fn prompts_list() -> Value {
    json!({
        "prompts": [
            {
                "name": "meeting_recap",
                "description": "Generate an executive recap with decisions and action items for a meeting.",
                "arguments": [{ "name": "meeting_id", "description": "NoteFlow meeting ID", "required": true }]
            },
            {
                "name": "cross_meeting_brief",
                "description": "Synthesize decisions and open questions about a topic across all meetings.",
                "arguments": [{ "name": "topic", "description": "Search topic or project keyword", "required": true }]
            }
        ]
    })
}

async fn get_prompt(pool: &SqlitePool, name: &str, args: &Value) -> Result<Value> {
    match name {
        "meeting_recap" => {
            let meeting_id = args
                .get("meeting_id")
                .and_then(|v| v.as_str())
                .context("Missing 'meeting_id'")?;
            let (title, created_at, _, summary, transcript) =
                fetch_meeting_bundle(pool, meeting_id, true, 1000).await?;
            let md = format_meeting_markdown(&title, &created_at, summary.as_ref(), &transcript);
            Ok(json!({
                "description": format!("Recap for {title}"),
                "messages": [{
                    "role": "user",
                    "content": {
                        "type": "text",
                        "text": format!("Summarize this meeting with key decisions, owners, and action items. Cite timestamps.\n\n{md}")
                    }
                }]
            }))
        }
        "cross_meeting_brief" => {
            let topic = args
                .get("topic")
                .and_then(|v| v.as_str())
                .context("Missing 'topic'")?;
            let search = call_tool(
                pool,
                false,
                "search_transcripts",
                &json!({ "query": topic, "limit": 10 }),
            )
            .await?;
            Ok(json!({
                "description": format!("Cross-meeting brief for '{topic}'"),
                "messages": [{
                    "role": "user",
                    "content": {
                        "type": "text",
                        "text": format!(
                            "Answer concisely using only these NoteFlow meeting excerpts about '{topic}'. Cite meeting title and timestamp for every claim.\n\n{}",
                            serde_json::to_string_pretty(&search)?
                        )
                    }
                }]
            }))
        }
        _ => anyhow::bail!("Unknown prompt: {name}"),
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
    let args: Vec<String> = std::env::args().collect();
    let cfg = parse_config(&args)?;

    if !cfg.db_path.exists() {
        eprintln!(
            "noteflow-mcp: database not found at {}. Pass --db <path> or set NOTEFLOW_DB_PATH.",
            cfg.db_path.display()
        );
        std::process::exit(1);
    }

    let options = SqliteConnectOptions::new()
        .filename(&cfg.db_path)
        .read_only(!cfg.allow_write);
    let pool = SqlitePoolOptions::new()
        .max_connections(2)
        .connect_with(options)
        .await
        .with_context(|| format!("Failed to open NoteFlow DB at {}", cfg.db_path.display()))?;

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

        let Some(req_id) = id else {
            continue;
        };

        let response = match method {
            "initialize" => json!({
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": PROTOCOL_VERSION,
                    "capabilities": {
                        "tools": {},
                        "resources": {},
                        "prompts": {}
                    },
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
                "result": tools_schema(cfg.allow_write)
            }),
            "tools/call" => {
                let tool_name = params.get("name").and_then(|v| v.as_str()).unwrap_or("");
                let arguments = params.get("arguments").cloned().unwrap_or(json!({}));
                match call_tool(&pool, cfg.allow_write, tool_name, &arguments).await {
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
                            "content": [{ "type": "text", "text": e.to_string() }],
                            "isError": true
                        }
                    }),
                }
            }
            "resources/list" => match list_resources(&pool).await {
                Ok(result) => json!({ "jsonrpc": "2.0", "id": req_id, "result": result }),
                Err(e) => json!({
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": { "code": -32000, "message": e.to_string() }
                }),
            },
            "resources/read" => {
                let uri = params.get("uri").and_then(|v| v.as_str()).unwrap_or("");
                match read_resource(&pool, uri).await {
                    Ok(result) => json!({ "jsonrpc": "2.0", "id": req_id, "result": result }),
                    Err(e) => json!({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "error": { "code": -32002, "message": e.to_string() }
                    }),
                }
            }
            "prompts/list" => json!({
                "jsonrpc": "2.0",
                "id": req_id,
                "result": prompts_list()
            }),
            "prompts/get" => {
                let name = params.get("name").and_then(|v| v.as_str()).unwrap_or("");
                let arguments = params.get("arguments").cloned().unwrap_or(json!({}));
                match get_prompt(&pool, name, &arguments).await {
                    Ok(result) => json!({ "jsonrpc": "2.0", "id": req_id, "result": result }),
                    Err(e) => json!({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "error": { "code": -32602, "message": e.to_string() }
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
    use super::*;

    #[test]
    fn fts_query_matches_main_app_rules() {
        assert_eq!(to_fts_query("coreml drop"), r#""coreml" "drop"*"#);
        assert_eq!(to_fts_query("coreml -"), r#""coreml"*"#);
        assert_eq!(to_fts_query(r#"say "hi""#), r#""say" """hi"""*"#);
        assert_eq!(to_fts_query(" - : ( "), "");
    }

    #[test]
    fn extracts_action_items_from_markdown_and_sections() {
        let sum = json!({
            "markdown": "## Summary\n- Good chat\n\n## Action Items\n- Andi sends pricing\n- [ ] Budi updates docs\n\n## Decisions\n- Ship Friday\n- [ ] Verify backup"
        });
        assert_eq!(
            extract_action_items(&sum),
            vec!["Andi sends pricing", "Budi updates docs", "Verify backup"]
        );
    }

    #[test]
    fn formats_obsidian_markdown_with_frontmatter_and_speakers() {
        let md = format_meeting_markdown(
            "Q1 \"Sync\"",
            "2027-01-01T10:00:00Z",
            Some(&json!({ "markdown": "## Key Points\n- Launch ready" })),
            &[(
                "00:05".to_string(),
                Some("Andi".to_string()),
                "Let's ship it".to_string(),
            )],
        );
        assert!(md.contains("title: \"Q1 \\\"Sync\\\"\""));
        assert!(md.contains("speakers: [\"Andi\"]"));
        assert!(md.contains("**[00:05] Andi:** Let's ship it"));
    }

    #[test]
    fn parses_resource_uris_and_gates_write_tools() {
        assert_eq!(parse_resource_uri("noteflow://meetings"), Some(None));
        assert_eq!(
            parse_resource_uri("noteflow://meetings/meeting-1"),
            Some(Some("meeting-1"))
        );
        assert_eq!(parse_resource_uri("noteflow://meetings/a/b"), None);

        let ro = tools_schema(false);
        let ro_names: Vec<&str> = ro["tools"]
            .as_array()
            .unwrap()
            .iter()
            .map(|t| t["name"].as_str().unwrap())
            .collect();
        assert!(!ro_names.contains(&"update_meeting_title"));
        assert!(!ro_names.contains(&"rename_speaker"));

        let rw = tools_schema(true);
        let rw_names: Vec<&str> = rw["tools"]
            .as_array()
            .unwrap()
            .iter()
            .map(|t| t["name"].as_str().unwrap())
            .collect();
        assert!(rw_names.contains(&"update_meeting_title"));
        assert!(rw_names.contains(&"rename_speaker"));
    }
}
