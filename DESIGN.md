# NoteFlow Design System

Warm Editorial visual system for NoteFlow. `frontend/src/app/globals.css` is the single source of truth for every token; `frontend/tailwind.config.js` maps semantic utilities onto those OKLCH custom properties.

## Palette (Warm Paper & Terracotta)

Two first-class themes persisted under `noteflow.theme`:
- **Light (Warm Paper)**: `#FAF8F4` canvas (`oklch(0.982 0.006 80)`), `#F3EFE8` sidebar panel (`oklch(0.952 0.01 75)`), `#FFFDF9` elevated surfaces, warm carbon ink (`oklch(0.205 0.008 60)`).
- **Dark (Warm Espresso)**: `#161412` canvas (`oklch(0.165 0.006 55)`), `#1D1A17` sidebar panel (`oklch(0.20 0.007 55)`), `#25211D` elevated surfaces, warm cream ink (`oklch(0.95 0.008 75)`).

Hue anchors:
- **Brand (38° Terracotta Clay)**: `oklch(0.555 0.145 38)` in light mode (white ink), `oklch(0.72 0.14 40)` in dark mode (dark espresso ink).
- **Signal Danger (22° Crimson)**: Reserved strictly for live recording state and destructive actions.
- **Warning (75° Ochre)**: Permission gaps and degraded states.
- **Info (195° Slate Teal)**: Local engine, hardware preset, and device readouts.

## Typography

Three deliberate voices loaded via `next/font/google`:
- **Plus Jakarta Sans** (`--font-sans`): UI navigation, controls, transcript body.
- **Newsreader** (`--font-serif`): Editorial headings, meeting titles, generated summary documents.
- **JetBrains Mono** (`--font-mono`): Timestamps, durations, model IDs, hardware metrics.

## Surface & Shape

Tactile stationery radii: `--r-sm 6px`, `--r-md 8px`, `--r-lg 12px`, `--r-xl 18px`.
Elevation combines warm hairlines (`--border-c`) with soft editorial shadows (`--shadow-pop`, `--shadow-float`).

## Layout Architecture

- **Resizable Left Navigation Rail** (`--rail`, 304px expanded / 56px collapsed) on `--panel`.
- **Workspace Top Bar (`WorkspaceHeader`)**: Sticky 44px editorial header showing current studio context, live capture status, and theme switcher.
- **Floating Studio Transport Dock**: Pill-shaped bottom recording control bar with live audio meter and elapsed timer.
