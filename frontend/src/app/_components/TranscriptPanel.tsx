import { VirtualizedTranscriptView } from '@/components/VirtualizedTranscriptView';
import { PermissionWarning } from '@/components/PermissionWarning';
import { Button } from '@ui/button';
import { Copy, GlobeIcon, NotebookPen } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@ui/popover';
import { getDraftNotes, setDraftNotes } from '@core/lib/meeting-notes';
import { useTranscripts } from '@core/providers/TranscriptContext';
import { useConfig } from '@core/providers/ConfigContext';
import { useRecordingState } from '@core/providers/RecordingStateContext';
import { usePermissionCheck } from '@core/hooks/usePermissionCheck';
import { ModalType } from '@core/hooks/useModalState';
import { useIsLinux } from '@core/hooks/usePlatform';
import { useLocale } from '@core/providers/LocaleContext';
import { useEffect, useMemo, useState } from 'react';

/**
 * The live capture surface. Header carries the machine facts (which model is
 * decoding, that it is doing so locally) alongside the actions — see
 * /PRODUCT.md principle 3, "make the local machine legible".
 */
interface TranscriptPanelProps {
  isProcessingStop: boolean;
  isStopping: boolean;
  showModal: (name: ModalType, message?: string) => void;
}

export function TranscriptPanel({
  isProcessingStop,
  isStopping,
  showModal,
}: TranscriptPanelProps) {
  const { transcripts, partialText, transcriptContainerRef, copyTranscript } = useTranscripts();
  const { transcriptModelConfig } = useConfig();
  const { isRecording, isPaused } = useRecordingState();
  const { checkPermissions, isChecking, hasSystemAudio, hasMicrophone } =
    usePermissionCheck();
  const isLinux = useIsLinux();
  const { t } = useLocale();
  const [draftNotes, setDraftNotesState] = useState('');

  useEffect(() => {
    setDraftNotesState(getDraftNotes());
  }, [isRecording]);

  const handleDraftNotesChange = (value: string) => {
    setDraftNotesState(value);
    setDraftNotes(value);
  };

  const segments = useMemo(
    () =>
      transcripts.map((t) => ({
        id: t.id,
        timestamp: t.audio_start_time ?? 0,
        endTime: t.audio_end_time,
        text: t.text,
        confidence: t.confidence,
        speaker: t.speaker,
      })),
    [transcripts]
  );

  const isLocal = transcriptModelConfig.provider === 'local';

  return (
    // Not a scroll container — VirtualizedTranscriptView owns scrolling, and a
    // second one here fights the virtualizer's measurements.
    <div ref={transcriptContainerRef} className="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
      {(isLocal || transcripts?.length > 0 || isRecording) && (
        <div className="flex h-10 shrink-0 items-center justify-end gap-1 border-b border-line/60 bg-canvas px-5">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" title={t('quickNotesDesc')}>
                <NotebookPen aria-hidden />
                <span className="hidden md:inline">{t('quickNotes')}</span>
                {draftNotes.trim().length > 0 && (
                  <span className="ml-1 h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-ink">{t('quickNotes')}</span>
                <span className="text-[11px] text-ink-faint">{t('quickNotesAutoHint')}</span>
              </div>
              <textarea
                value={draftNotes}
                onChange={(e) => handleDraftNotesChange(e.target.value)}
                placeholder={t('quickNotesPlaceholder')}
                rows={6}
                className="w-full resize-y rounded-md border border-line bg-sunken/60 px-2.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/30"
              />
            </PopoverContent>
          </Popover>
          {isLocal && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => showModal('languageSettings')}
            >
              <GlobeIcon aria-hidden />
              <span className="hidden md:inline">{t('languageBtn')}</span>
            </Button>
          )}
          {transcripts?.length > 0 && (
            <Button variant="ghost" size="sm" onClick={copyTranscript}>
              <Copy aria-hidden />
              <span className="hidden md:inline">{t('copyTranscript')}</span>
            </Button>
          )}
        </div>
      )}

      {!isRecording && !isChecking && !isLinux && (
        <div className="shrink-0 px-4 pt-4">
          <div className="mx-auto max-w-measure">
            <PermissionWarning
              hasMicrophone={hasMicrophone}
              hasSystemAudio={hasSystemAudio}
              onRecheck={checkPermissions}
              isRechecking={isChecking}
            />
          </div>
        </div>
      )}

      {/* pb leaves room for the floating transport */}
      <div className="min-h-0 flex-1 pb-24">
        <div className="mx-auto h-full max-w-measure">
          <VirtualizedTranscriptView
            segments={segments}
            isRecording={isRecording}
            isPaused={isPaused}
            isProcessing={isProcessingStop}
            isStopping={isStopping}
            partialText={partialText}
            showConfidence={true}
          />
        </div>
      </div>
    </div>
  );
}
