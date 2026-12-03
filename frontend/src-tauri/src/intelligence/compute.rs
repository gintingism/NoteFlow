//! Runtime compute preferences (Auto / GPU / CPU, CPU thread cap, RAM budget).
//!
//! Persisted as `<app_data_dir>/compute_settings.json` and read by the
//! `llama-helper` sidecar on spawn (`NOTEFLOW_COMPUTE_MODE`, `NOTEFLOW_CPU_THREADS`).

use std::path::Path;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, Runtime};

use crate::capture::audio::hardware_detector::{GpuType, HardwareProfile};

const SETTINGS_FILENAME: &str = "compute_settings.json";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ComputeMode {
    Auto,
    Gpu,
    Cpu,
}

impl Default for ComputeMode {
    fn default() -> Self {
        Self::Auto
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ComputeSettings {
    /// "auto" (use GPU if available), "gpu" (prefer GPU offload), or "cpu" (CPU-only).
    #[serde(default)]
    pub mode: ComputeMode,
    /// 0 means automatic (`optimal_compute_threads`); otherwise explicit thread cap.
    #[serde(default)]
    pub cpu_threads: u8,
    /// Safe RAM percentage budget for model sizing (50 = Eco, 60 = Balanced, 75 = Performance).
    #[serde(default = "default_ram_budget")]
    pub ram_budget_percent: u8,
}

fn default_ram_budget() -> u8 {
    60
}

impl Default for ComputeSettings {
    fn default() -> Self {
        Self {
            mode: ComputeMode::Auto,
            cpu_threads: 0,
            ram_budget_percent: default_ram_budget(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComputeStatus {
    pub settings: ComputeSettings,
    pub gpu_name: String,
    pub gpu_backend: String,
    pub has_gpu: bool,
    pub memory_gb: u8,
    pub cpu_cores: u8,
    pub recommended_threads: usize,
    pub effective_gpu_enabled: bool,
}

pub fn load_compute_settings_from_dir(app_data_dir: &Path) -> ComputeSettings {
    let path = app_data_dir.join(SETTINGS_FILENAME);
    let Ok(raw) = std::fs::read_to_string(&path) else {
        return ComputeSettings::default();
    };
    serde_json::from_str(&raw).unwrap_or_default()
}

pub fn save_compute_settings_to_dir(
    app_data_dir: &Path,
    settings: &ComputeSettings,
) -> Result<(), String> {
    if !app_data_dir.exists() {
        std::fs::create_dir_all(app_data_dir)
            .map_err(|e| format!("Failed to create app data dir: {e}"))?;
    }
    let path = app_data_dir.join(SETTINGS_FILENAME);
    let body = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Failed to serialize compute settings: {e}"))?;
    std::fs::write(&path, body).map_err(|e| format!("Failed to write compute settings: {e}"))
}

fn build_status(settings: ComputeSettings) -> ComputeStatus {
    let profile = HardwareProfile::detect();
    let gpu_backend = match profile.gpu_type {
        GpuType::Metal => "Metal",
        GpuType::Cuda => "CUDA / Vulkan",
        GpuType::Vulkan => "Vulkan",
        GpuType::OpenCL => "OpenCL",
        GpuType::None => "CPU",
    };
    let effective_gpu_enabled = match settings.mode {
        ComputeMode::Cpu => false,
        ComputeMode::Auto | ComputeMode::Gpu => profile.has_gpu_acceleration,
    };

    ComputeStatus {
        settings,
        gpu_name: HardwareProfile::detect_gpu_name(),
        gpu_backend: gpu_backend.to_string(),
        has_gpu: profile.has_gpu_acceleration,
        memory_gb: profile.memory_gb,
        cpu_cores: profile.cpu_cores,
        recommended_threads: profile.optimal_compute_threads(),
        effective_gpu_enabled,
    }
}

#[tauri::command]
pub async fn get_compute_settings<R: Runtime>(app: AppHandle<R>) -> ComputeStatus {
    let settings = app
        .path()
        .app_data_dir()
        .map(|d| load_compute_settings_from_dir(&d))
        .unwrap_or_default();
    let fallback = settings.clone();
    tokio::task::spawn_blocking(move || build_status(settings))
        .await
        .unwrap_or_else(|_| build_status(fallback))
}

#[tauri::command]
pub async fn save_compute_settings<R: Runtime>(
    app: AppHandle<R>,
    mut settings: ComputeSettings,
) -> Result<ComputeStatus, String> {
    let profile = HardwareProfile::detect();
    settings.cpu_threads = settings.cpu_threads.min(profile.cpu_cores);
    settings.ram_budget_percent = settings.ram_budget_percent.clamp(40, 85);

    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?;
    save_compute_settings_to_dir(&dir, &settings)?;

    // Restart sidecar lazily so the next summary/audio request spawns with updated GPU/CPU env vars.
    let _ = crate::intelligence::summary::summary_engine::force_shutdown_sidecar().await;

    let fallback = settings.clone();
    Ok(tokio::task::spawn_blocking(move || build_status(settings))
        .await
        .unwrap_or_else(|_| build_status(fallback)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saves_and_loads_compute_settings_roundtrip() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(load_compute_settings_from_dir(dir.path()), ComputeSettings::default());

        let custom = ComputeSettings {
            mode: ComputeMode::Cpu,
            cpu_threads: 4,
            ram_budget_percent: 50,
        };
        save_compute_settings_to_dir(dir.path(), &custom).unwrap();
        assert_eq!(load_compute_settings_from_dir(dir.path()), custom);
    }

    #[test]
    fn cpu_mode_forces_gpu_disabled() {
        let status = build_status(ComputeSettings {
            mode: ComputeMode::Cpu,
            cpu_threads: 0,
            ram_budget_percent: 60,
        });
        assert!(!status.effective_gpu_enabled);
    }
}
