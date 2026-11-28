'use client';

import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { ExternalLink, Loader2, Search, ChevronDown, ChevronRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@ui/button';
import { Input } from '@ui/input';
import { useLocale } from '@core/providers/LocaleContext';

interface HfModelItem {
  id: string;
  author?: string | null;
  downloads: number;
  likes: number;
  last_modified?: string | null;
}

interface HfSummaryFileItem {
  path: string;
  size_mb: number;
  fits_ram: boolean;
  download_url: string;
}

interface HfSummaryRepoFiles {
  repo_id: string;
  memory_gb: number;
  max_recommended_mb: number;
  files: HfSummaryFileItem[];
}

export function HfSummaryDiscovery() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [models, setModels] = useState<HfModelItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [repoFiles, setRepoFiles] = useState<Record<string, HfSummaryRepoFiles>>({});
  const [loadingRepo, setLoadingRepo] = useState<string | null>(null);
  const { t } = useLocale();

  const runSearch = async (searchQuery: string) => {
    setSearching(true);
    try {
      const results = await invoke<HfModelItem[]>('search_hf_summary_models_cmd', {
        query: searchQuery,
        limit: 10,
      });
      setModels(results);
    } catch (err) {
      toast.error('Hugging Face search failed', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSearching(false);
    }
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && models.length === 0) {
      runSearch('');
    }
  };

  const handleInspectRepo = async (repoId: string) => {
    if (expandedRepo === repoId) {
      setExpandedRepo(null);
      return;
    }
    setExpandedRepo(repoId);
    if (repoFiles[repoId]) return;

    setLoadingRepo(repoId);
    try {
      const data = await invoke<HfSummaryRepoFiles>('get_hf_summary_repo_files_cmd', {
        repoId,
      });
      setRepoFiles((prev) => ({ ...prev, [repoId]: data }));
    } catch (err) {
      toast.error(`Failed to load files for ${repoId}`, {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoadingRepo(null);
    }
  };

  const openExternal = (url: string) => {
    invoke('open_external_url', { url }).catch(console.error);
  };

  return (
    <div className="rounded-lg border border-line bg-elevated p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-md font-medium text-ink">
            {t('hfDiscoveryTitle')}
          </h3>
          <p className="mt-0.5 text-sm text-ink-muted">
            {t('hfDiscoveryDesc')}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleToggle}>
          {open ? t('hideHub') : t('browseHf')}
        </Button>
      </div>

      {open && (
        <div className="mt-4 space-y-3 border-t border-line pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query);
            }}
            className="flex gap-2"
          >
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search GGUF models (e.g. Qwen3.5, Gemma-4, LFM2.5)..."
              className="flex-1 bg-sunken"
            />
            <Button type="submit" size="sm" disabled={searching}>
              {searching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Search className="h-3.5 w-3.5" aria-hidden />
              )}
              {t('search')}
            </Button>
          </form>

          {searching && models.length === 0 ? (
            <div className="flex items-center gap-2 py-4 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Querying Hugging Face Hub…
            </div>
          ) : models.length === 0 ? (
            <p className="py-3 text-sm text-ink-muted">No matching GGUF repositories found.</p>
          ) : (
            <ul className="divide-y divide-line rounded-md border border-line bg-canvas">
              {models.map((item) => {
                const isExpanded = expandedRepo === item.id;
                const detail = repoFiles[item.id];
                const isLoading = loadingRepo === item.id;

                return (
                  <li key={item.id} className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleInspectRepo(item.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left hover:text-brand"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                        )}
                        <span className="readout truncate text-xs font-medium text-ink">
                          {item.id}
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="readout text-2xs text-ink-faint">
                          {item.downloads.toLocaleString()} dl
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openExternal(`https://huggingface.co/${item.id}`)}
                          title="Open repository on Hugging Face"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-2.5 pl-6">
                        {isLoading ? (
                          <div className="flex items-center gap-2 py-2 text-xs text-ink-muted">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                            Checking GGUF files against system RAM…
                          </div>
                        ) : detail && detail.files.length > 0 ? (
                          <div className="space-y-1.5">
                            <p className="readout text-2xs text-ink-faint">
                              Safe budget for your {detail.memory_gb} GB RAM: ≤{' '}
                              {(detail.max_recommended_mb / 1024).toFixed(1)} GB
                            </p>
                            {detail.files.slice(0, 8).map((file) => (
                              <div
                                key={file.path}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line/70 bg-panel px-2.5 py-1.5"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  {file.fits_ram ? (
                                    <CheckCircle2
                                      className="h-3.5 w-3.5 shrink-0 text-brand"
                                      aria-hidden
                                    />
                                  ) : (
                                    <AlertTriangle
                                      className="h-3.5 w-3.5 shrink-0 text-warn-ink"
                                      aria-hidden
                                    />
                                  )}
                                  <span className="readout truncate text-2xs text-ink">
                                    {file.path}
                                  </span>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                  <span className="readout text-2xs text-ink-muted">
                                    {(file.size_mb / 1024).toFixed(2)} GB
                                  </span>
                                  <span
                                    className={
                                      file.fits_ram
                                        ? 'rounded-full bg-brand-soft px-2 py-0.5 text-2xs font-medium text-brand-soft-ink'
                                        : 'rounded-full bg-warn-soft px-2 py-0.5 text-2xs font-medium text-warn-ink'
                                    }
                                  >
                                    {file.fits_ram ? t('fitsRam') : t('tooLarge')}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openExternal(file.download_url)}
                                    title="Download GGUF from Hugging Face"
                                  >
                                    <ExternalLink className="h-3 w-3" aria-hidden />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="py-1 text-xs text-ink-muted">
                            No .gguf files found in main branch.
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
