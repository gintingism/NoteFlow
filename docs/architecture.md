# NoteFlow Architecture

NoteFlow is a cross-platform desktop application built with Tauri 2 (Rust backend) and Next.js 16 (React + TypeScript frontend).

## Frontend (`frontend/src/`)

The UI uses a layered feature-first structure with path aliases defined in `frontend/tsconfig.json`:

- `@core/*` (`src/core/`) — Shared state providers, hooks, Tauri IPC services, config, constants, utilities, and TypeScript definitions.
- `@shell/*` (`src/shell/`) — Application frame (`StudioFrame`), sticky `WorkspaceHeader`, resizable `NavigationRail`, `BrandMark`, and `AboutDialog`.
- `@features/*` (`src/features/`) — Independent product domains: `meetings`, `summary`, `editor`, `onboarding`, `import-audio`, `database-import`, and `recovery`.
- `@ui/*` (`src/ui/`) — Base accessible Radix/Tailwind primitives driven by the Warm Paper & Terracotta OKLCH tokens in `src/app/globals.css`.

## Rust Backend (`frontend/src-tauri/src/`)

The native core is split into five domain modules plus IPC wiring:

- `capture/` — OS audio capture (`audio/` via WASAPI loopback on Windows, Core Audio on macOS, PulseAudio/PipeWire on Linux) and meeting app detection (`call_detector.rs`).
- `intelligence/` — Local speech-to-text (`stt/` powered by `transcribe.cpp` + Hugging Face GGUF hub) and local/cloud meeting summarization (`summary/` + bundled `llama-helper` sidecar).
- `providers/` — Optional LLM provider clients (`ollama`, `openai`, `anthropic`, `groq`, `openrouter`).
- `storage/` — Local SQLite database (`database/` with `sqlx` migrations), user configuration (`config.rs`), and onboarding state (`onboarding.rs`).
- `desktop/` — Native OS shell integration (`tray.rs`, `notifications/`, `console_utils/`).
- `api/` — Tauri command handlers exposed to the frontend.

## Data flow

1. `capture/audio` records microphone and system audio streams, normalizes loudness, and resamples to 16 kHz.
2. `intelligence/stt` decodes audio chunks locally into timestamped transcript segments emitted over Tauri events.
3. `storage/database` saves meetings, transcripts, audio paths, and summaries in a local SQLite database.
4. `intelligence/summary` generates structured meeting notes locally via `llama-helper` or an optional configured provider.
