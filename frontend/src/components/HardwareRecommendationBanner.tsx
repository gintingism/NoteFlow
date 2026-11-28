'use client';

import { useCallback, useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Cpu, Globe, RefreshCw, Check, FolderOpen } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@ui/button';
import { useLocale } from '@core/providers/LocaleContext';

export interface HardwareRecommendation {
  tier_id: string;
  tier_label: string;
  memory_gb: number;
  cpu_cores: number;
  gpu_backend: string;
  has_gpu: boolean;
  multilingual: boolean;
  asr_model: string;
  summary_model: string;
  context_size: number;
  catalog_updated_at: string;
  catalog_source: string;
  reason: string;
}

interface RemoteCatalogStatus {
  updated_at: string;
  source: string;
  tiers_count: number;
}

interface HardwareRecommendationBannerProps {
  mode: 'transcription' | 'summary';
  currentModel?: string;
  onApply: (recommendedModel: string) => void | Promise<void>;
}

export function HardwareRecommendationBanner({
  mode,
  currentModel,
  onApply,
}: HardwareRecommendationBannerProps) {
  const [multilingual, setMultilingual] = useState(true);
  const [rec, setRec] = useState<HardwareRecommendation | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const { t } = useLocale();

  const loadRecommendation = useCallback(async (isMulti: boolean) => {
    try {
      const data = await invoke<HardwareRecommendation>('get_hardware_recommendation', {
        multilingual: isMulti,
      });
      setRec(data);
    } catch (err) {
      console.error('Failed to load hardware recommendation:', err);
    }
  }, []);

  useEffect(() => {
    loadRecommendation(multilingual);
  }, [multilingual, loadRecommendation]);

  const handleRefreshCatalog = async () => {
    setIsRefreshing(true);
    try {
      const status = await invoke<RemoteCatalogStatus>('refresh_remote_model_catalog');
      await loadRecommendation(multilingual);
      if (status.source === 'remote') {
        toast.success(`Model catalog updated (${status.updated_at})`);
      } else {
        toast.info(`Using bundled catalog (${status.updated_at})`);
      }
    } catch (err) {
      toast.error('Could not check remote catalog', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  if (!rec) return null;

  const targetModel = mode === 'transcription' ? rec.asr_model : rec.summary_model;
  const isAlreadySelected = currentModel === targetModel;

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApply(targetModel);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="mb-5 rounded-lg border border-line bg-elevated p-4 shadow-pop">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-brand-soft text-brand-soft-ink">
              <Cpu className="h-3.5 w-3.5" aria-hidden />
            </span>
            <h4 className="font-serif text-md font-medium text-ink">
              {t('recommendedForPc')}
            </h4>
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-2xs font-medium text-brand-soft-ink">
              {rec.tier_label}
            </span>
            <span className="readout text-2xs text-ink-faint">
              {rec.memory_gb} GB RAM · {rec.cpu_cores} cores · {rec.gpu_backend}
            </span>
          </div>

          <p className="text-sm text-ink-muted">
            {t('bestMatch')}{' '}
            <code className="readout rounded bg-sunken px-1.5 py-0.5 text-xs text-ink">
              {targetModel}
            </code>
            {mode === 'summary' && (
              <span className="readout ml-2 text-2xs text-ink-faint">
                ctx {rec.context_size.toLocaleString()}
              </span>
            )}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMultilingual((v) => !v)}
            title="Switch between Multilingual (Indonesian/Global) and English/European recommendation"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden />
            {multilingual ? t('multilingualId') : t('englishEu')}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              invoke(
                mode === 'transcription' ? 'open_models_folder' : 'open_summary_models_folder'
              ).catch((err) =>
                toast.error('Could not open models folder', {
                  description: String(err),
                })
              )
            }
            title={mode === 'transcription' ? 'Ctrl+Shift+T' : 'Ctrl+Shift+M'}
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden />
            {mode === 'transcription' ? t('openTranscriptFolder') : t('openLlmFolder')}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRefreshCatalog}
            disabled={isRefreshing}
            title={`Catalog ${rec.catalog_updated_at} (${rec.catalog_source})`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden />
            {t('checkUpdates')}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleApply}
            disabled={isAlreadySelected || isApplying}
          >
            {isAlreadySelected ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden />
                {t('active')}
              </>
            ) : (
              t('useRecommended')
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
