'use client';

import React, { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Copy, Check, Plug } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@ui/button';
import { Switch } from '@ui/switch';
import { useLocale } from '@core/providers/LocaleContext';

interface McpConfigInfo {
  binaryPath: string;
  binaryExists: boolean;
  dbPath: string;
}

export function McpSettings() {
  const { t } = useLocale();
  const [info, setInfo] = useState<McpConfigInfo | null>(null);
  const [allowWrite, setAllowWrite] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    invoke<McpConfigInfo>('get_mcp_config_info')
      .then(setInfo)
      .catch((err) => console.error('Failed to load MCP config info:', err));
  }, []);

  const buildConfig = () => {
    const args: string[] = [];
    if (allowWrite) args.push('--allow-write');
    return JSON.stringify(
      {
        mcpServers: {
          noteflow: {
            command: info?.binaryPath || 'noteflow-mcp',
            args,
          },
        },
      },
      null,
      2
    );
  };

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(label);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      toast.error(t('mcpCopyFailed'));
    }
  };

  return (
    <section className="mb-6 border-b border-line pb-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-medium text-ink">
            <Plug className="h-4 w-4 text-brand" aria-hidden />
            {t('mcpTitle')}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">{t('mcpDesc')}</p>
        </div>
        <span
          className={`readout rounded-full border px-2.5 py-0.5 text-2xs ${
            info?.binaryExists
              ? 'border-brand/30 bg-brand-soft text-brand-soft-ink'
              : 'border-line bg-sunken text-ink-muted'
          }`}
        >
          {info?.binaryExists ? t('mcpBundled') : t('mcpManualBuild')}
        </span>
      </div>

      {info && (
        <div className="mt-4 space-y-3 rounded-lg border border-line bg-panel p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink">{t('mcpAllowWriteLabel')}</p>
              <p className="text-2xs text-ink-muted">{t('mcpAllowWriteDesc')}</p>
            </div>
            <Switch checked={allowWrite} onCheckedChange={setAllowWrite} />
          </div>

          <div className="space-y-1.5 border-t border-line pt-3 text-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-ink-muted">{info.binaryPath}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 shrink-0 gap-1 px-2 text-2xs"
                onClick={() => copyText('path', info.binaryPath, t('mcpPathCopied'))}
              >
                {copiedKey === 'path' ? (
                  <Check className="h-3 w-3 text-brand" aria-hidden />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden />
                )}
                <span>{t('mcpCopyPath')}</span>
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => copyText('claude', buildConfig(), t('mcpConfigCopied'))}
            >
              {copiedKey === 'claude' ? (
                <Check className="h-3.5 w-3.5 text-brand" aria-hidden />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden />
              )}
              <span>{t('mcpCopyConfig')}</span>
            </Button>
          </div>

          <pre className="overflow-x-auto rounded-md border border-line bg-sunken p-3 font-mono text-[11px] leading-relaxed text-ink-muted">
            {buildConfig()}
          </pre>
        </div>
      )}
    </section>
  );
}
