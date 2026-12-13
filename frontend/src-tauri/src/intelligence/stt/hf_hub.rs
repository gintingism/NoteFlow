// transcribe_engine/hf_hub.rs
//
// Dynamic Hugging Face Hub integration for discovering and downloading
// community transcription models (GGUF).

use anyhow::{anyhow, Result};
use log::info;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::time::Duration;

const HF_API_BASE: &str = "https://huggingface.co/api";
const USER_AGENT: &str = "NoteFlow/1.4 (Desktop; ASR Model Hub)";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HfModelItem {
    pub id: String,
    pub author: Option<String>,
    #[serde(default)]
    pub downloads: u64,
    #[serde(default)]
    pub likes: u64,
    pub pipeline_tag: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub last_modified: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HfFileItem {
    pub path: String,
    pub size: Option<u64>,
    pub r#type: String,
}

/// Search Hugging Face models by query with ASR/GGUF filters.
pub async fn search_hf_models(query: &str, limit: usize) -> Result<Vec<HfModelItem>> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .user_agent(USER_AGENT)
        .build()?;

    let trimmed = query.trim();
    let limit_str = limit.to_string();

    let url = if trimmed.is_empty() {
        // Default: discover popular ASR / transcribe GGUF models
        format!(
            "{}/models?filter=gguf&pipeline_tag=automatic-speech-recognition&sort=downloads&direction=-1&limit={}",
            HF_API_BASE, limit_str
        )
    } else {
        let encoded: String = trimmed
            .chars()
            .map(|c| match c {
                ' ' => '+',
                'a'..='z' | 'A'..='Z' | '0'..='9' | '-' | '_' | '.' | '~' => c,
                _ => '+',
            })
            .collect();
        format!(
            "{}/models?search={}&filter=gguf&limit={}&full=false",
            HF_API_BASE, encoded, limit_str
        )
    };

    info!("Searching Hugging Face models (url: '{}')", url);
    let resp = client.get(&url).send().await?;
    if !resp.status().is_success() {
        return Err(anyhow!("Hugging Face API returned error status: {}", resp.status()));
    }

    let items: Vec<HfModelItem> = resp.json().await?;
    Ok(items)
}

/// Search Hugging Face GGUF text-generation models for local summarization.
pub async fn search_hf_summary_models(query: &str, limit: usize) -> Result<Vec<HfModelItem>> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .user_agent(USER_AGENT)
        .build()?;

    let trimmed = query.trim();
    let limit_str = limit.clamp(1, 30).to_string();

    let url = if trimmed.is_empty() {
        format!(
            "{}/models?filter=gguf&pipeline_tag=text-generation&sort=downloads&direction=-1&limit={}",
            HF_API_BASE, limit_str
        )
    } else {
        let encoded: String = trimmed
            .chars()
            .map(|c| match c {
                ' ' => '+',
                'a'..='z' | 'A'..='Z' | '0'..='9' | '-' | '_' | '.' | '~' => c,
                _ => '+',
            })
            .collect();
        format!(
            "{}/models?search={}&filter=gguf&pipeline_tag=text-generation&sort=downloads&direction=-1&limit={}&full=false",
            HF_API_BASE, encoded, limit_str
        )
    };

    info!("Searching Hugging Face summary GGUF models (url: '{}')", url);
    let resp = client.get(&url).send().await?;
    if !resp.status().is_success() {
        return Err(anyhow!(
            "Hugging Face API returned error status: {}",
            resp.status()
        ));
    }

    let items: Vec<HfModelItem> = resp.json().await?;
    Ok(items)
}

/// Validate a Hugging Face `owner/repo` identifier against path/query injection.
fn validate_repo_id(repo_id: &str) -> Result<&str> {
    let trimmed = repo_id.trim();
    let mut parts = trimmed.split('/');
    let (Some(owner), Some(repo), None) = (parts.next(), parts.next(), parts.next()) else {
        return Err(anyhow!("Invalid Hugging Face repository ID: '{}'", repo_id));
    };
    let valid_part = |s: &str| {
        !s.is_empty()
            && s != "."
            && s != ".."
            && s.chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
    };
    if !valid_part(owner) || !valid_part(repo) {
        return Err(anyhow!("Invalid Hugging Face repository ID: '{}'", repo_id));
    }
    Ok(trimmed)
}

/// List files in a Hugging Face repository, filtering for GGUF and audio model files.
pub async fn get_hf_repo_files(repo_id: &str) -> Result<Vec<HfFileItem>> {
    let safe_repo_id = validate_repo_id(repo_id)?;
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .user_agent(USER_AGENT)
        .build()?;

    let url = format!("{}/models/{}/tree/main", HF_API_BASE, safe_repo_id);
    info!("Fetching Hugging Face repo tree: {}", url);

    let resp = client.get(&url).send().await?;
    if !resp.status().is_success() {
        return Err(anyhow!(
            "Failed to fetch files for repository '{}': HTTP {}",
            safe_repo_id,
            resp.status()
        ));
    }

    let all_files: Vec<HfFileItem> = resp.json().await?;
    // Filter to only include safe top-level .gguf (or .bin) files
    let filtered = all_files
        .into_iter()
        .filter(|f| {
            f.r#type == "file"
                && !f.path.contains('/')
                && !f.path.contains('\\')
                && !f.path.contains("..")
                && (f.path.ends_with(".gguf") || f.path.ends_with(".bin"))
        })
        .collect();

    Ok(filtered)
}

/// Import a local GGUF file from the user's filesystem into the models directory.
pub async fn import_local_gguf(source_path: &Path, models_dir: &Path) -> Result<PathBuf> {
    if !source_path.exists() {
        return Err(anyhow!("Source file does not exist: {}", source_path.display()));
    }

    let ext = source_path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("");
    if ext != "gguf" && ext != "bin" {
        return Err(anyhow!(
            "Invalid file format: expected a .gguf file, found '{}'",
            ext
        ));
    }

    let file_name = source_path
        .file_name()
        .ok_or_else(|| anyhow!("Invalid source filename"))?;
    let target_path = models_dir.join(file_name);

    if !models_dir.exists() {
        tokio::fs::create_dir_all(models_dir).await?;
    }

    info!(
        "Copying local GGUF model: {} -> {}",
        source_path.display(),
        target_path.display()
    );
    tokio::fs::copy(source_path, &target_path).await?;
    Ok(target_path)
}
