# noteflow-mcp

Local Model Context Protocol (MCP) stdio server for connecting AI agents (Claude Desktop, Cursor, Windsurf, Cline, etc.) to your NoteFlow SQLite database (`meeting_minutes.db`).

Bundled with NoteFlow installers, or build manually:

```bash
cargo build --release -p noteflow-mcp
```

## Configure

Read-only by default (safe for agents):

```json
{
  "mcpServers": {
    "noteflow": {
      "command": "/path/to/noteflow-mcp",
      "args": []
    }
  }
}
```

Pass `--allow-write` to enable `update_meeting_title` and `rename_speaker`. Pass `--db /path/to/meeting_minutes.db` or set `NOTEFLOW_DB_PATH` to override the default database location.

## Capabilities

- **Tools (read-only default):** `list_meetings`, `search_transcripts`, `get_meeting`, `get_action_items`, `export_meeting_markdown`, `get_meeting_stats`
- **Tools (opt-in `--allow-write`):** `update_meeting_title`, `rename_speaker`
- **Resources:** `noteflow://meetings`, `noteflow://meetings/{id}`
- **Prompts:** `meeting_recap`, `cross_meeting_brief`
