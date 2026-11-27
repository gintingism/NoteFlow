# Building NoteFlow from Source

## Prerequisites

- **Node.js 22+** with `pnpm` (v10+)
- **Rust stable toolchain** (1.88+)
- **CMake** and a C/C++ compiler:
  - Windows: Visual Studio Build Tools (Desktop development with C++)
  - macOS: Xcode Command Line Tools (`xcode-select --install`)
  - Linux: `build-essential`, `pkg-config`, `libwebkit2gtk-4.1-dev`, `libasound2-dev`, `libssl-dev`, `libgtk-3-dev`

## Build steps

```bash
git clone https://github.com/gintingism/NoteFlow.git
cd NoteFlow/frontend
pnpm install
```

### Development mode

```bash
# CPU default
pnpm run tauri:dev:cpu

# Hardware-accelerated builds
pnpm run tauri:dev:vulkan   # Windows / Linux (AMD, Intel, NVIDIA)
pnpm run tauri:dev:cuda     # Windows / Linux (NVIDIA CUDA)
pnpm run tauri:dev:metal    # macOS (Apple Silicon)
pnpm run tauri:dev:rocm     # Linux (AMD ROCm)
```

### Production bundle

```bash
# Auto-detect GPU or specify a backend explicitly
pnpm run tauri:build
pnpm run tauri:build:vulkan
pnpm run tauri:build:cpu
```

Compiled installers are placed under `frontend/src-tauri/target/release/bundle/`.
