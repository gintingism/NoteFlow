# noteflow-mcp

Read-only local Model Context Protocol (MCP) stdio server for querying your NoteFlow SQLite database (`meeting_minutes.db`).

## Build

```bash
cargo build --release -p noteflow-mcp
```

## Configure in Claude Desktop / Cursor

```json
{
  "mcpServers": {
    "noteflow": {
      "command": "/path/to/target/release/noteflow-mcp",
      "args": []
    }
  }
}
```

Pass `--db /path/to/meeting_minutes.db` or set `NOTEFLOW_DB_PATH` if your database lives in a non-default location.

## Exposed Tools (Read-Only)

- `list_meetings`: lists recent meetings ordered by last update.
- `search_transcripts`: SQLite FTS5 full-text search across transcripts and summaries.
- `get_meeting`: returns metadata, summary, and timestamped transcript for one `meeting_id`.
