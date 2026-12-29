'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { invoke } from '@tauri-apps/api/core';
import { Search, Copy, FileText, MessageSquareText, Loader2, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@ui/dialog';
import { Button } from '@ui/button';
import { Input } from '@ui/input';
import { useLocale } from '@core/providers/LocaleContext';

interface SearchHit {
  id: string;
  title: string;
  matchContext: string;
  timestamp: string;
  kind: string;
}

export const OPEN_ASK_MEETINGS_EVENT = 'noteflow-open-ask-meetings';

export function openAskMeetingsDialog() {
  window.dispatchEvent(new CustomEvent(OPEN_ASK_MEETINGS_EVENT));
}

export function AskMeetingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const hits = await invoke<SearchHit[]>('api_search_transcripts', {
        query: trimmed,
        authToken: null,
      });
      setResults(hits || []);
      setSearched(true);
    } catch (err) {
      console.error('Cross-meeting search failed:', err);
      toast.error(t('askSearchFailed'));
      setResults([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      runSearch(query);
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open, runSearch]);

  const handleOpenMeeting = (id: string) => {
    onOpenChange(false);
    router.push(`/meeting-details?id=${encodeURIComponent(id)}`);
  };

  const handleCopyContext = async () => {
    if (results.length === 0) return;
    const text = results
      .map(
        (r) =>
          `## ${r.title} (${r.kind}${r.timestamp ? ` @ ${r.timestamp}` : ''})\n${r.matchContext}`
      )
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t('askCopied'));
    } catch {
      toast.error(t('askSearchFailed'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden bg-canvas">
        <DialogHeader className="border-b border-line px-5 pt-5 pb-3.5 pr-12">
          <DialogTitle className="font-serif text-lg font-medium text-ink">
            {t('askTitle')}
          </DialogTitle>
          <DialogDescription className="text-xs text-ink-muted">
            {t('askDesc')}
          </DialogDescription>
        </DialogHeader>

        <div className="border-b border-line bg-panel px-5 py-3">
          <div className="relative flex items-center gap-2">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-ink-faint"
              aria-hidden
            />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('askPlaceholder')}
              className="pl-9 bg-canvas"
            />
            {results.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyContext}
                className="shrink-0 gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden />
                <span className="hidden sm:inline">{t('askCopyContext')}</span>
              </Button>
            )}
          </div>
        </div>

        <div className="max-h-[55vh] min-h-[180px] overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden />
              <span>{t('askSearching')}</span>
            </div>
          ) : !query.trim() ? (
            <p className="py-12 text-center text-sm text-ink-faint">{t('askEmptyHint')}</p>
          ) : searched && results.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-muted">{t('askNoResults')}</p>
          ) : (
            <ul className="space-y-2">
              {results.map((hit) => (
                <li key={`${hit.id}-${hit.kind}-${hit.timestamp}`}>
                  <button
                    type="button"
                    onClick={() => handleOpenMeeting(hit.id)}
                    className="group w-full rounded-lg border border-line bg-elevated px-3.5 py-2.5 text-left transition-colors duration-fast hover:border-brand/45 hover:bg-panel"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {hit.kind === 'summary' ? (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
                        ) : (
                          <MessageSquareText
                            className="h-3.5 w-3.5 shrink-0 text-info-ink"
                            aria-hidden
                          />
                        )}
                        <span className="truncate text-sm font-medium text-ink">
                          {hit.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {hit.timestamp && (
                          <span className="readout text-2xs text-ink-faint">{hit.timestamp}</span>
                        )}
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-ink-faint transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
                          aria-hidden
                        />
                      </div>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                      {hit.matchContext}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
