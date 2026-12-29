'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { HardDrive, Mic, FileText, SlidersHorizontal, Keyboard, Languages, Search } from 'lucide-react';
import { useConfig } from '@core/providers/ConfigContext';
import { useRecordingState } from '@core/providers/RecordingStateContext';
import { useSidebar } from '@shell/NavigationRail/SidebarProvider';
import { useLocale } from '@core/providers/LocaleContext';
import { openShortcutsDialog } from '@shell/KeyboardShortcuts';
import { AskMeetingsDialog, OPEN_ASK_MEETINGS_EVENT } from '@/components/AskMeetingsDialog';

/**
 * Editorial workspace header bar rendered above the active route content.
 * Displays studio context, active engine readout, EN/ID switcher, and shortcuts trigger.
 */
export function WorkspaceHeader() {
  const pathname = usePathname();
  const { transcriptModelConfig } = useConfig();
  const { isRecording } = useRecordingState();
  const { currentMeeting } = useSidebar();
  const { locale, toggleLocale, t } = useLocale();
  const [askOpen, setAskOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setAskOpen(true);
    window.addEventListener(OPEN_ASK_MEETINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ASK_MEETINGS_EVENT, onOpen);
  }, []);

  const isSettings = pathname?.startsWith('/settings');
  const isMeetingView = pathname?.startsWith('/meeting-details');
  const isLocal = transcriptModelConfig.provider === 'local';

  const sectionLabel = isSettings
    ? t('workspaceSettings')
    : isMeetingView
      ? currentMeeting?.title || t('meetingDocument')
      : t('captureStudio');

  const SectionIcon = isSettings
    ? SlidersHorizontal
    : isMeetingView
      ? FileText
      : Mic;

  return (
    <div className="sticky top-0 z-sticky flex h-11 shrink-0 items-center justify-between border-b border-line bg-canvas/90 px-5 backdrop-blur-sm">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand-soft-ink">
          <SectionIcon className="h-3.5 w-3.5" aria-hidden />
        </span>
        <span className="truncate font-serif text-md font-medium tracking-[-0.015em] text-ink">
          {sectionLabel}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isRecording && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger-soft px-2.5 py-0.5 text-2xs font-medium text-danger-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-danger animate-live" />
            {t('liveCapture')}
          </span>
        )}

        <span
          title={
            isLocal
              ? 'Running speech recognition locally on this device'
              : `Speech recognition provider: ${transcriptModelConfig.provider}`
          }
          className="hidden items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-0.5 text-2xs text-ink-muted sm:inline-flex"
        >
          <HardDrive className="h-3 w-3 text-info-ink" aria-hidden />
          <span className="readout max-w-[180px] truncate">
            {transcriptModelConfig.model || t('noAsrModel')}
          </span>
        </span>

        <button
          type="button"
          onClick={() => setAskOpen(true)}
          title={t('askTooltip')}
          aria-label={t('askTooltip')}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-2 text-2xs text-ink-muted transition-colors duration-fast hover:border-line-strong hover:text-ink"
        >
          <Search className="h-3 w-3 text-ink-muted" aria-hidden />
          <kbd className="readout hidden text-[10px] text-ink-faint lg:inline">Ctrl+Shift+F</kbd>
        </button>

        <button
          type="button"
          onClick={toggleLocale}
          title={t('languageTooltip')}
          aria-label={t('languageTooltip')}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-2 text-2xs font-medium text-ink-muted transition-colors duration-fast hover:border-line-strong hover:text-ink"
        >
          <Languages className="h-3 w-3 text-brand" aria-hidden />
          <span className="readout uppercase">{locale}</span>
        </button>

        <button
          type="button"
          onClick={openShortcutsDialog}
          title={t('shortcutsTooltip')}
          aria-label={t('shortcutsTooltip')}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-panel px-2 text-2xs text-ink-muted transition-colors duration-fast hover:border-line-strong hover:text-ink"
        >
          <Keyboard className="h-3.5 w-3.5" aria-hidden />
          <kbd className="readout hidden text-[10px] text-ink-faint md:inline">Ctrl+/</kbd>
        </button>
      </div>

      <AskMeetingsDialog open={askOpen} onOpenChange={setAskOpen} />
    </div>
  );
}
