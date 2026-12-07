<div align="center">
  <img src="frontend/src-tauri/icons/128x128.png" width="72" height="72" alt="NoteFlow">
  <h1>NoteFlow</h1>
  <p><strong>Lightweight, local meeting recorder and speech transcription app</strong></p>
  <p>
    <a href="https://github.com/gintingism/NoteFlow/actions/workflows/build-windows.yml"><img src="https://img.shields.io/github/actions/workflow/status/gintingism/NoteFlow/build-windows.yml?label=Windows%20Build&logo=windows" alt="Windows Build"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue" alt="License: GPL v3"></a>
    <img src="https://img.shields.io/badge/RAM-4GB%20Friendly-green" alt="RAM Friendly">
    <img src="https://img.shields.io/badge/Privacy-Local%20Only-blue" alt="Local Only">
  </p>
  <p align="center">
    Records meeting audio, generates live transcripts, and creates structured summaries entirely on your machine. No accounts, no paywalls, and no cloud requests unless you add your own API key.
  </p>
</div>

## What NoteFlow does

NoteFlow is a desktop app for Windows, macOS, and Linux. It records your microphone alongside system audio, transcribes speech in real time, and turns the transcript into structured meeting minutes using local AI models.

Everything stays on your device. Audio files and the SQLite database live on your local drive, so private conversations never leave your machine.

## Key capabilities

1. **Hugging Face Model Hub**
   Search Hugging Face for ASR speech models inside the app. Browse repository file trees to pick quantized GGUF weights, download them with one click, or import local GGUF files already on your drive.

2. **Hardware Presets**
   * **Eco Mode (Moonshine Streaming Tiny, ~48 MB)**: Built for dual-core processors, thin laptops, and 4 GB RAM systems. Uses under 150 MB of memory.
   * **Balanced Mode (Parakeet TDT 0.6B)**: Fast and accurate speech recognition for quad-core laptops with 8 GB RAM.
   * **Quality Mode (Granite Speech Plus)**: Higher precision for multi-speaker meetings on workstations with dedicated hardware.

3. **Hardware and GPU Support**
   * **NVIDIA GPUs**: CUDA or Vulkan compute.
   * **AMD GPUs**: Vulkan on Windows and ROCm on Linux.
   * **Intel GPUs**: Vulkan across integrated and discrete Arc graphics.
   * **Apple Silicon**: Metal acceleration.
   * **CPUs**: Built with tinyBLAS and AVX2 vector math for stable execution on Intel Core and AMD Ryzen processors, including systems without AVX-512.

4. **Clean Windows Audio Capture**
   Captures microphone and speaker audio via WASAPI loopback without locking app volume at 1% in the Windows Volume Mixer.

## Hardware presets

Select a preset at any time under **Settings > Transcription Models**:

| Preset | Model | Size | Typical RAM | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **Eco** | Moonshine Streaming Tiny | ~48 MB | Under 150 MB | Dual-core CPUs, thin laptops, 4 GB RAM |
| **Balanced** | Parakeet TDT 0.6B | ~600 MB | ~1.2 GB | Quad-core CPUs, general laptops, 8 GB RAM |
| **Quality** | Granite Speech Plus | ~1.6 GB | ~3.0 GB | Multi-core PCs, workstations, dedicated GPUs |

## Prebuilt installers

Prebuilt installers are built automatically through GitHub Actions:

1. Open the [GitHub Actions](https://github.com/gintingism/NoteFlow/actions) tab and select the latest workflow run.
2. Scroll to **Artifacts** at the bottom of the page.
3. Download the archive for your platform (for example `noteflow-windows-x64-release-1.4.1.zip`).
4. Extract the folder and run the installer.

## How it works

1. **Audio Capture**: Records microphone and system audio via native OS capture (WASAPI loopback on Windows, Core Audio on macOS, PulseAudio/PipeWire on Linux).
2. **Audio Processing**: Normalizes and resamples the stream to 16 kHz.
3. **Speech Transcription**: Feeds audio buffers to the local speech model via `transcribe.cpp`.
4. **Summary Generation**: Turns the transcript into key points, decisions, and action items using the bundled `llama.cpp` engine or an optional cloud provider.

## Building from source

### Requirements
* Node.js 22 or newer with `pnpm`
* Rust stable toolchain
* CMake

### Build commands

```bash
# Clone repository
git clone https://github.com/gintingism/NoteFlow.git
cd NoteFlow/frontend

# Install dependencies
pnpm install

# Start development app using CPU mode
pnpm run tauri:dev:cpu

# Or start with GPU acceleration
pnpm run tauri:dev:vulkan
```

## Author

Created and maintained by Bonifasius Toto Neguisa Ginting ([@gintingism](https://github.com/gintingism)).

## Credits and license

NoteFlow builds on earlier MIT-licensed work from Meetily (Zackriya Solutions) and Conversationaly (Michael Bykovski), along with `transcribe.cpp` and `llama.cpp` for local inference.

Modified and new code in this repository is distributed under the [GNU General Public License v3.0](LICENSE). Original MIT copyright and permission notices are preserved in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
