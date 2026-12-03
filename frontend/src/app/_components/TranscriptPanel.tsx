import { VirtualizedTranscriptView } from '@/components/VirtualizedTranscriptView';
import { PermissionWarning } from '@/components/PermissionWarning';
import { Button } from '@ui/button';
import { Copy, GlobeIcon } from 'lucide-react';
import { useTranscripts } from '@core/providers/TranscriptContext';
import { useConfig } from '@core/providers/ConfigContext';
import { useRecordingState } from '@core/providers/RecordingStateContext';
import { usePermissionCheck } from '@core/hooks/usePermissionCheck';
import { ModalType } from '@core/hooks/useModalState';
import { useIsLinux } from '@core/hooks/usePlatform';
import { useLocale } from '@core/providers/LocaleContext';
import { useMemo } from 'react';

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
      {(isLocal || transcripts?.length > 0) && (
        <div className="flex h-10 shrink-0 items-center justify-end gap-1 border-b border-line/60 bg-canvas px-5">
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
