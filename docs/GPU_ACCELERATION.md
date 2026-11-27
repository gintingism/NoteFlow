# GPU Acceleration in NoteFlow

NoteFlow runs two local inference engines that can use your GPU:

1. **Speech transcription** (`transcribe.cpp`)
2. **Meeting summarization** (`llama-helper` / `llama.cpp`)

## Supported backends

| Platform | GPU / Hardware | Cargo Feature |
| :--- | :--- | :--- |
| Windows | NVIDIA | `--features cuda` or `--features vulkan` |
| Windows | AMD / Intel Arc / iGPU | `--features vulkan` |
| macOS | Apple Silicon | `--features metal` (enabled by default) |
| Linux | NVIDIA | `--features cuda` or `--features vulkan` |
| Linux | AMD | `--features rocm` or `--features vulkan` |
| Any | CPU fallback | Default (tinyBLAS + AVX2, no AVX-512 required) |

## Choosing a backend at build time

From `frontend/`:

```bash
pnpm run tauri:build:vulkan
pnpm run tauri:build:cuda
pnpm run tauri:build:metal
pnpm run tauri:build:rocm
pnpm run tauri:build:cpu
```
