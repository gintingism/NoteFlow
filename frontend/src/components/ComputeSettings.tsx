'use client';

import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Cpu, Gpu, MemoryStick } from 'lucide-react';
import { toast } from 'sonner';
import { useLocale } from '@core/providers/LocaleContext';

type ComputeMode = 'auto' | 'gpu' | 'cpu';

interface ComputeSettingsData {
  mode: ComputeMode;
  cpu_threads: number;
  ram_budget_percent: number;
}

interface ComputeStatus {
  settings: ComputeSettingsData;
  gpu_name: string;
  gpu_backend: string;
  has_gpu: boolean;
  memory_gb: number;
  cpu_cores: number;
  recommended_threads: number;
  effective_gpu_enabled: boolean;
}

export function ComputeSettings() {
  const { t } = useLocale();
  const [status, setStatus] = useState<ComputeStatus | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    invoke<ComputeStatus>('get_compute_settings')
      .then(setStatus)
      .catch((err) => console.error('Failed to load compute settings:', err));
  }, []);

  const updateSettings = async (patch: Partial<ComputeSettingsData>) => {
    if (!status) return;
    const next: ComputeSettingsData = { ...status.settings, ...patch };
    setSaving(true);
    try {
      const updated = await invoke<ComputeStatus>('save_compute_settings', {
        settings: next,
      });
      setStatus(updated);
      toast.success(t('computeSaved'));
    } catch (err) {
      toast.error(t('computeSaveError'), {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  };

  if (!status) return null;

  const { settings } = status;
  const threadChoices = [0, 2, 4, 6, 8].filter(
    (n) => n === 0 || n <= status.cpu_cores
  );

  return (
    <section className="mb-8 space-y-4 border-b border-line pb-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-ink">{t('computeTitle')}</h2>
          <p className="mt-0.5 text-sm text-ink-muted">{t('computeDesc')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-2xs">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1 text-ink-muted">
            <Gpu className="h-3.5 w-3.5 text-brand" aria-hidden />
            <span className="readout max-w-[220px] truncate">{status.gpu_name}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1 text-ink-muted">
            <Cpu className="h-3.5 w-3.5 text-info-ink" aria-hidden />
            <span className="readout">{status.cpu_cores} {t('computeCores')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1 text-ink-muted">
            <MemoryStick className="h-3.5 w-3.5 text-info-ink" aria-hidden />
            <span className="readout">{status.memory_gb} GB RAM</span>
          </span>
        </div>
      </div>

      <div className="grid gap-4 pt-1 sm:grid-cols-3">
        {/* Compute Mode: Auto / GPU / CPU */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">{t('computeModeLabel')}</p>
          <div className="inline-flex w-full rounded-md border border-line bg-sunken p-0.5">
            {(
              [
                ['auto', t('computeModeAuto')],
                ['gpu', t('computeModeGpu')],
                ['cpu', t('computeModeCpu')],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                disabled={saving}
                onClick={() => updateSettings({ mode })}
                className={`flex-1 rounded-sm px-2 py-1.5 text-xs font-medium transition-colors duration-fast ${
                  settings.mode === mode
                    ? 'bg-elevated text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* CPU Thread Cap */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">{t('computeThreadsLabel')}</p>
          <div className="inline-flex w-full rounded-md border border-line bg-sunken p-0.5">
            {threadChoices.map((n) => (
              <button
                key={n}
                type="button"
                disabled={saving}
                onClick={() => updateSettings({ cpu_threads: n })}
                className={`flex-1 rounded-sm px-2 py-1.5 text-xs font-medium transition-colors duration-fast ${
                  settings.cpu_threads === n
                    ? 'bg-elevated text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {n === 0 ? `${t('computeThreadsAuto')} (${status.recommended_threads})` : n}
              </button>
            ))}
          </div>
        </div>

        {/* RAM Budget */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-ink-muted">{t('computeRamLabel')}</p>
          <div className="inline-flex w-full rounded-md border border-line bg-sunken p-0.5">
            {(
              [
                [50, t('computeRamEco')],
                [60, t('computeRamBalanced')],
                [75, t('computeRamPerf')],
              ] as const
            ).map(([pct, label]) => (
              <button
                key={pct}
                type="button"
                disabled={saving}
                onClick={() => updateSettings({ ram_budget_percent: pct })}
                className={`flex-1 rounded-sm px-2 py-1.5 text-xs font-medium transition-colors duration-fast ${
                  settings.ram_budget_percent === pct
                    ? 'bg-elevated text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
