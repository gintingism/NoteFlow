'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { invoke } from '@tauri-apps/api/core';
import { Keyboard } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@ui/dialog';
import { useSidebar } from '@shell/NavigationRail/SidebarProvider';
import { useLocale, TranslationKey } from '@core/providers/LocaleContext';

export const OPEN_SHORTCUTS_EVENT = 'noteflow-open-shortcuts';

interface ShortcutSpec {
  keys: string[];
  labelKey: TranslationKey;
}

const SHORTCUTS: ShortcutSpec[] = [
  { keys: ['Ctrl', 'Shift', 'R'], labelKey: 'shortcutRecord' },
  { keys: ['Alt', 'M'], labelKey: 'shortcutMuteMic' },
  { keys: ['Ctrl', 'K'], labelKey: 'shortcutSearch' },
  { keys: ['Ctrl', 'Shift', 'F'], labelKey: 'shortcutAskMeetings' },
  { keys: ['Ctrl', 'B'], labelKey: 'shortcutSidebar' },
  { keys: ['Ctrl', '1'], labelKey: 'shortcutHome' },
  { keys: ['Ctrl', ','], labelKey: 'shortcutSettings' },
  { keys: ['Ctrl', 'Shift', 'L'], labelKey: 'shortcutLanguage' },
  { keys: ['Ctrl', 'Shift', 'T'], labelKey: 'shortcutTranscriptFolder' },
  { keys: ['Ctrl', 'Shift', 'M'], labelKey: 'shortcutLlmFolder' },
  { keys: ['Ctrl', '/'], labelKey: 'shortcutHelp' },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function openShortcutsDialog() {
  window.dispatchEvent(new CustomEvent(OPEN_SHORTCUTS_EVENT));
}

export function KeyboardShortcuts() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { isCollapsed, toggleCollapse } = useSidebar();
  const { toggleLocale, t } = useLocale();

  useEffect(() => {
    const onOpenEvent = () => setOpen(true);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpenEvent);

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const typing = isTypingTarget(e.target);

      // Ctrl/Cmd + K: focus sidebar search (works even when typing)
      if (mod && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isCollapsed) toggleCollapse();
        setTimeout(() => {
          const input = document.querySelector<HTMLInputElement>(
            'aside input[type="search"], aside input[type="text"]'
          );
          input?.focus();
          input?.select();
        }, 20);
        return;
      }

      // Ctrl/Cmd + / or ? outside text inputs: toggle shortcut help dialog
      if ((mod && e.key === '/') || (!mod && !typing && e.key === '?')) {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      // Alt + M outside text inputs: mute / unmute microphone during recording
      if (e.altKey && !mod && !e.shiftKey && !typing && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('noteflow-toggle-mic-mute'));
        return;
      }

      if (!mod) return;

      // Ctrl/Cmd + Shift + R: start / stop recording
      if (e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('start-recording-from-sidebar'));
        return;
      }

      // Ctrl/Cmd + Shift + F: open cross-meeting search & Ask dialog
      if (e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('noteflow-open-ask-meetings'));
        return;
      }

      // Ctrl/Cmd + Shift + L: toggle EN / ID language
      if (e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleLocale();
        return;
      }

      // Ctrl/Cmd + Shift + T: open transcript models folder
      if (e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        invoke('open_models_folder').catch((err) =>
          toast.error('Failed to open transcript models folder', {
            description: String(err),
          })
        );
        return;
      }

      // Ctrl/Cmd + Shift + M: open LLM summary models folder
      if (e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        invoke('open_summary_models_folder').catch((err) =>
          toast.error('Failed to open LLM models folder', {
            description: String(err),
          })
        );
        return;
      }

      // Ctrl/Cmd + B: toggle sidebar rail
      if (!e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleCollapse();
        return;
      }

      // Ctrl/Cmd + ,: open Settings
      if (!e.shiftKey && e.key === ',') {
        e.preventDefault();
        router.push('/settings');
        return;
      }

      // Ctrl/Cmd + 1: open Capture Studio
      if (!e.shiftKey && e.key === '1') {
        e.preventDefault();
        router.push('/');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpenEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isCollapsed, toggleCollapse, router, toggleLocale]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-serif text-xl font-medium text-ink">
            <Keyboard className="h-4 w-4 text-brand" aria-hidden />
            {t('shortcutsHeading')}
          </DialogTitle>
          <DialogDescription className="text-sm text-ink-muted">
            {t('shortcutsSubtitle')}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 divide-y divide-line rounded-lg border border-line bg-canvas">
          {SHORTCUTS.map((item) => (
            <div
              key={item.labelKey}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5"
            >
              <span className="text-sm text-ink">{t(item.labelKey)}</span>
              <div className="flex shrink-0 items-center gap-1">
                {item.keys.map((key) => (
                  <kbd
                    key={key}
                    className="readout rounded-sm border border-line-strong bg-sunken px-1.5 py-0.5 text-2xs font-medium text-ink-muted"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
