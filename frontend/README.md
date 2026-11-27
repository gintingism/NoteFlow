# NoteFlow Frontend

Next.js 16 + React 19 + Tailwind CSS 4 interface for the NoteFlow desktop application.

## Structure

- `src/app/` — App Router screens (`/`, `/meeting-details`, `/notes/[id]`, `/settings`, `/nudge`) and Warm Editorial OKLCH tokens (`globals.css`).
- `src/core/` — Shared providers, hooks, IPC services, config, constants, utilities, and types.
- `src/shell/` — App frame (`StudioFrame`), `WorkspaceHeader`, `NavigationRail`, `BrandMark`, and `AboutDialog`.
- `src/features/` — Domain modules (`meetings`, `summary`, `editor`, `onboarding`, `import-audio`, `database-import`, `recovery`).
- `src/ui/` — Base Radix UI primitives.

## Commands

```bash
pnpm install
pnpm dev              # Next.js dev server on http://localhost:3118
pnpm build            # Production static export (out/)
pnpm exec tsc --noEmit
```
