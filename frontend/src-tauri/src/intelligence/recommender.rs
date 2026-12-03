//! Hardware- and locale-aware model recommender with remote catalog refresh.
//!
//! Uses `HardwareProfile::detect()` (RAM, CPU cores, GPU backend) plus an
//! optional multilingual flag to pick the best-fitting ASR and summary models.
//! Fetches `catalog/models.json` from GitHub with a 24h local cache and falls
//! back to the embedded catalog when offline.

use std::path::PathBuf;
use std::time::{Duration, SystemTime};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, Runtime};

use crate::capture::audio::hardware_detector::{GpuType, HardwareProfile};

const REMOTE_CATALOG_URL: &str =
    "https://raw.githubusercontent.com/gintingism/NoteFlow/main/catalog/models.json";
const CACHE_FILENAME: &str = "model_catalog_cache.json";
const CACHE_TTL: Duration = Duration::from_secs(24 * 60 * 60);
const EMBEDDED_CATALOG_JSON: &str = include_str!("../../../../catalog/models.json");

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CatalogTier {
    pub id: String,
    pub label: String,
    pub max_ram_gb: u8,
    pub context_size: u32,
    pub asr_english: String,
    pub asr_multilingual: String,
    pub summary_english: String,
    pub summary_multilingual: String,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModelCatalog {
    pub schema_version: u32,
    pub updated_at: String,
    pub tiers: Vec<CatalogTier>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareRecommendation {
    pub tier_id: String,
    pub tier_label: String,
    pub memory_gb: u8,
    pub cpu_cores: u8,
    pub gpu_backend: String,
    pub has_gpu: bool,
    pub multilingual: bool,
    pub asr_model: String,
    pub summary_model: String,
    pub context_size: u32,
    pub catalog_updated_at: String,
    pub catalog_source: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RemoteCatalogStatus {
    pub updated_at: String,
    pub source: String,
    pub tiers_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HfSummaryFileItem {
    pub path: String,
    pub size_mb: u64,
    pub fits_ram: bool,
    pub download_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HfSummaryRepoFiles {
    pub repo_id: String,
    pub memory_gb: u8,
    pub max_recommended_mb: u64,
    pub files: Vec<HfSummaryFileItem>,
}

/// Conservative GGUF file size budget based on user's configured RAM percentage
/// (default 60%) so OS + KV cache stay out of heavy swap.
pub fn max_recommended_gguf_mb(memory_gb: u8, budget_percent: u8) -> u64 {
    let pct = budget_percent.clamp(40, 85) as u64;
    ((memory_gb as u64) * 1024 * pct) / 100
}

fn gpu_label(gpu: GpuType) -> &'static str {
    match gpu {
        GpuType::Metal => "Metal",
        GpuType::Cuda => "CUDA",
        GpuType::Vulkan => "Vulkan",
        GpuType::OpenCL => "OpenCL",
        GpuType::None => "CPU",
    }
}

fn embedded_catalog() -> ModelCatalog {
    serde_json::from_str(EMBEDDED_CATALOG_JSON)
        .expect("embedded catalog/models.json must be valid JSON")
}

fn cache_path<R: Runtime>(app: &AppHandle<R>) -> Option<PathBuf> {
    app.path()
        .app_data_dir()
        .ok()
        .map(|dir| dir.join(CACHE_FILENAME))
}

fn load_fresh_cached_catalog<R: Runtime>(app: &AppHandle<R>) -> Option<ModelCatalog> {
    let path = cache_path(app)?;
    let meta = std::fs::metadata(&path).ok()?;
    let modified = meta.modified().ok()?;
    if SystemTime::now().duration_since(modified).ok()? > CACHE_TTL {
        return None;
    }
    let raw = std::fs::read_to_string(&path).ok()?;
    serde_json::from_str(&raw).ok()
}

fn load_best_local_catalog<R: Runtime>(app: &AppHandle<R>) -> (ModelCatalog, &'static str) {
    if let Some(cached) = load_fresh_cached_catalog(app) {
        return (cached, "remote-cache");
    }
    (embedded_catalog(), "bundled")
}

/// Pure tier resolver used by both runtime commands and unit tests.
pub fn resolve_recommendation(
    catalog: &ModelCatalog,
    memory_gb: u8,
    cpu_cores: u8,
    gpu_type: GpuType,
    multilingual: bool,
    catalog_source: &str,
) -> HardwareRecommendation {
    let tier = catalog
        .tiers
        .iter()
        .find(|t| memory_gb <= t.max_ram_gb)
        .or_else(|| catalog.tiers.last())
        .expect("catalog must have at least one tier");

    let asr_model = if multilingual {
        tier.asr_multilingual.clone()
    } else {
        tier.asr_english.clone()
    };

    let summary_model = if multilingual {
        tier.summary_multilingual.clone()
    } else {
        tier.summary_english.clone()
    };

    let gpu_name = gpu_label(gpu_type);
    let lang_note = if multilingual {
        "multilingual (incl. Indonesian)"
    } else {
        "English / European"
    };

    HardwareRecommendation {
        tier_id: tier.id.clone(),
        tier_label: tier.label.clone(),
        memory_gb,
        cpu_cores,
        gpu_backend: gpu_name.to_string(),
        has_gpu: gpu_type != GpuType::None,
        multilingual,
        asr_model,
        summary_model,
        context_size: tier.context_size,
        catalog_updated_at: catalog.updated_at.clone(),
        catalog_source: catalog_source.to_string(),
        reason: format!(
            "{} tier ({} GB RAM, {} cores, {}) tuned for {} meetings.",
            tier.label, memory_gb, cpu_cores, gpu_name, lang_note
        ),
    }
}

/// Returns the best built-in summary model ID for the current machine's RAM.
pub fn recommend_summary_model_for_current_system() -> &'static str {
    let profile = HardwareProfile::detect();
    match profile.memory_gb {
        0..=6 => "qwen3.5:2b",
        7..=14 => "qwen3.5:4b",
        15..=28 => "gemma4:e4b",
        _ => "gemma4:26b-a4b",
    }
}

/// Return hardware- and locale-matched ASR + summary model recommendations.
#[tauri::command]
pub fn get_hardware_recommendation<R: Runtime>(
    app: AppHandle<R>,
    multilingual: Option<bool>,
) -> HardwareRecommendation {
    let profile = HardwareProfile::detect();
    let (catalog, source) = load_best_local_catalog(&app);
    resolve_recommendation(
        &catalog,
        profile.memory_gb,
        profile.cpu_cores,
        profile.gpu_type,
        multilingual.unwrap_or(true),
        source,
    )
}

/// Fetch the latest `catalog/models.json` from GitHub and cache it locally for 24h.
/// Falls back cleanly to the bundled catalog if offline or unreachable.
#[tauri::command]
pub async fn refresh_remote_model_catalog<R: Runtime>(
    app: AppHandle<R>,
) -> Result<RemoteCatalogStatus, String> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(6))
        .user_agent("NoteFlow/1.4 (Desktop; Model Catalog)")
        .build()
        .map_err(|e| format!("HTTP client error: {e}"))?;

    match client.get(REMOTE_CATALOG_URL).send().await {
        Ok(resp) if resp.status().is_success() => {
            let body = resp
                .text()
                .await
                .map_err(|e| format!("Failed reading catalog response: {e}"))?;
            let parsed: ModelCatalog = serde_json::from_str(&body)
                .map_err(|e| format!("Invalid remote catalog JSON: {e}"))?;

            if let Some(path) = cache_path(&app) {
                if let Some(parent) = path.parent() {
                    let _ = std::fs::create_dir_all(parent);
                }
                let _ = std::fs::write(&path, &body);
            }

            Ok(RemoteCatalogStatus {
                updated_at: parsed.updated_at,
                source: "remote".to_string(),
                tiers_count: parsed.tiers.len(),
            })
        }
        _ => {
            let fallback = embedded_catalog();
            Ok(RemoteCatalogStatus {
                updated_at: fallback.updated_at,
                source: "bundled-offline".to_string(),
                tiers_count: fallback.tiers.len(),
            })
        }
    }
}

/// Search Hugging Face live for GGUF text-generation models suitable for summarization.
#[tauri::command]
pub async fn search_hf_summary_models_cmd(
    query: String,
    limit: Option<usize>,
) -> Result<Vec<crate::intelligence::stt::hf_hub::HfModelItem>, String> {
    crate::intelligence::stt::hf_hub::search_hf_summary_models(&query, limit.unwrap_or(12))
        .await
        .map_err(|e| format!("Hugging Face search failed: {e}"))
}

/// List `.gguf` files in a Hugging Face repo annotated with whether each file
/// fits within this PC's configured RAM budget.
#[tauri::command]
pub async fn get_hf_summary_repo_files_cmd<R: Runtime>(
    app: AppHandle<R>,
    repo_id: String,
) -> Result<HfSummaryRepoFiles, String> {
    let profile = HardwareProfile::detect();
    let budget_pct = app
        .path()
        .app_data_dir()
        .map(|d| crate::intelligence::compute::load_compute_settings_from_dir(&d).ram_budget_percent)
        .unwrap_or(60);
    let max_mb = max_recommended_gguf_mb(profile.memory_gb, budget_pct);
    let raw_files = crate::intelligence::stt::hf_hub::get_hf_repo_files(&repo_id)
        .await
        .map_err(|e| format!("Failed to list repo files: {e}"))?;

    let mut files: Vec<HfSummaryFileItem> = raw_files
        .into_iter()
        .filter(|f| f.path.ends_with(".gguf"))
        .map(|f| {
            let size_mb = f.size.unwrap_or(0) / (1024 * 1024);
            let fits_ram = size_mb > 0 && size_mb <= max_mb;
            let download_url = format!(
                "https://huggingface.co/{}/resolve/main/{}",
                repo_id.trim(),
                f.path
            );
            HfSummaryFileItem {
                path: f.path,
                size_mb,
                fits_ram,
                download_url,
            }
        })
        .collect();

    // Surface RAM-fitting files first, then smallest-to-largest within each group.
    files.sort_by(|a, b| b.fits_ram.cmp(&a.fits_ram).then(a.size_mb.cmp(&b.size_mb)));

    Ok(HfSummaryRepoFiles {
        repo_id,
        memory_gb: profile.memory_gb,
        max_recommended_mb: max_mb,
        files,
    })
}

/// Open the local LLM summary models directory in the OS file manager, creating
/// it first if no summary models have been downloaded yet.
#[tauri::command]
pub async fn open_summary_models_folder<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?;
    let dir = crate::intelligence::summary::summary_engine::models::get_models_directory(
        &app_data_dir,
    );
    if !dir.exists() {
        std::fs::create_dir_all(&dir)
            .map_err(|e| format!("Failed to create summary models folder: {e}"))?;
    }

    #[cfg(target_os = "macos")]
    let program = "open";
    #[cfg(target_os = "windows")]
    let program = "explorer";
    #[cfg(target_os = "linux")]
    let program = "xdg-open";

    std::process::Command::new(program)
        .arg(&dir)
        .spawn()
        .map_err(|e| format!("Failed to open summary models folder: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_all_four_ram_tiers_and_language_modes() {
        let catalog = embedded_catalog();

        let eco_id = resolve_recommendation(&catalog, 4, 4, GpuType::None, true, "bundled");
        assert_eq!(eco_id.tier_id, "eco");
        assert_eq!(eco_id.asr_model, "qwen3-asr-0.6b-q4");
        assert_eq!(eco_id.summary_model, "qwen3.5:2b");

        let eco_en = resolve_recommendation(&catalog, 4, 4, GpuType::None, false, "bundled");
        assert_eq!(eco_en.asr_model, "moonshine-streaming-tiny-q8");
        assert_eq!(eco_en.summary_model, "lfm2.5:2.6b");

        let balanced_id =
            resolve_recommendation(&catalog, 8, 8, GpuType::Vulkan, true, "bundled");
        assert_eq!(balanced_id.tier_id, "balanced");
        assert_eq!(balanced_id.asr_model, "whisper-large-v3-turbo-q4");
        assert_eq!(balanced_id.summary_model, "qwen3.5:4b");

        let ws_en = resolve_recommendation(&catalog, 16, 8, GpuType::Cuda, false, "bundled");
        assert_eq!(ws_en.tier_id, "workstation");
        assert_eq!(ws_en.asr_model, "parakeet-tdt-0.6b-v3-q8");
        assert_eq!(ws_en.summary_model, "gemma4:e4b");

        let studio = resolve_recommendation(&catalog, 32, 16, GpuType::Metal, true, "bundled");
        assert_eq!(studio.tier_id, "studio");
        assert_eq!(studio.summary_model, "gemma4:26b-a4b");

        assert_eq!(max_recommended_gguf_mb(4, 60), 2457);
        assert_eq!(max_recommended_gguf_mb(8, 50), 4096);
        assert_eq!(max_recommended_gguf_mb(16, 75), 12288);
    }
}
