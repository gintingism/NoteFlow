# Contributing to NoteFlow

Contributions are welcome under the [GNU General Public License v3.0](LICENSE).

## Getting started

1. Fork `https://github.com/gintingism/NoteFlow` and clone your fork locally.
2. Create a topic branch from `main` (`git checkout -b fix/your-topic`).
3. Follow the build setup in [docs/BUILDING.md](docs/BUILDING.md).

## Project layout

- `frontend/src/core/` — Shared hooks, providers, services, config, and types.
- `frontend/src/shell/` — App frame (`StudioFrame`), top `WorkspaceHeader`, `NavigationRail`, and `BrandMark`.
- `frontend/src/features/` — Domain modules (`summary`, `editor`, `meetings`, `onboarding`, `import-audio`, `database-import`, `recovery`).
- `frontend/src/ui/` — Base UI primitives mapped to OKLCH tokens in `src/app/globals.css`.
- `frontend/src-tauri/src/` — Rust backend organized into `capture/`, `intelligence/`, `providers/`, `storage/`, `desktop/`, and `api/`.

## Submitting changes

- Run `pnpm exec tsc --noEmit` and `pnpm run build` in `frontend/` before opening a pull request.
- Keep UI tokens in `frontend/src/app/globals.css` rather than hardcoding palette colors in components.
- Keep pull requests focused on one change and describe how you tested it.
