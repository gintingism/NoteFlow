# Installing NoteFlow

Download the latest installer for your operating system from [GitHub Releases](https://github.com/gintingism/NoteFlow/releases) or the latest workflow artifact in [GitHub Actions](https://github.com/gintingism/NoteFlow/actions).

## Windows (x64)

1. Download and extract `noteflow-windows-x64-release-<version>.zip`, or download the `.exe` / `.msi` installer directly.
2. If Windows SmartScreen warns about an unsigned publisher, select **More info** and then **Run anyway**.
3. Launch **NoteFlow** and select a hardware preset (Eco, Balanced, or Quality) under **Settings > Transcription**.

## macOS (Apple Silicon)

1. Open the `.dmg` archive and drag **NoteFlow** into **Applications**.
2. Because builds are ad-hoc signed, clear the quarantine attribute if macOS blocks the first launch:
   ```bash
   xattr -dr com.apple.quarantine /Applications/NoteFlow.app
   ```
3. Grant Microphone and Screen & System Audio Recording permissions when prompted.

## Linux (x64)

Install the package format for your distribution:

```bash
# Debian / Ubuntu
sudo dpkg -i noteflow_<version>_amd64.deb

# AppImage
chmod +x NoteFlow_<version>_amd64.AppImage
./NoteFlow_<version>_amd64.AppImage
```

## macOS Bluetooth playback note

When playing back 48 kHz recordings on macOS while Bluetooth headphones are connected in Hands-Free Profile (HFP), macOS may downsample playback audio. Use wired headphones or built-in speakers when reviewing recordings on macOS.
