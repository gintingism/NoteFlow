import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppVersion } from '@core/hooks/useAppVersion';
import { UpdateDialog } from '@/components/UpdateDialog';
import { updateService, UpdateInfo } from '@core/services/updateService';
import { useLocale } from '@core/providers/LocaleContext';
import { Button } from '@ui/button';
import { Mark, Wordmark } from './BrandMark';
import { ConsoleToggle } from '@/components/ConsoleToggle';
import { Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export function About() {
  const currentVersion = useAppVersion();
  const { t } = useLocale();
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);

  const facts = [
    [t('aboutFactAudioTerm'), t('aboutFactAudioDetail')],
    [t('aboutFactSttTerm'), t('aboutFactSttDetail')],
    [t('aboutFactHubTerm'), t('aboutFactHubDetail')],
    [t('aboutFactSummaryTerm'), t('aboutFactSummaryDetail')],
    [t('aboutFactStorageTerm'), t('aboutFactStorageDetail')],
  ] as const;

  const handleCheckForUpdates = async () => {
    setIsChecking(true);
    try {
      const info = await updateService.checkForUpdates(true);
      setUpdateInfo(info);
      if (info.available) setShowUpdateDialog(true);
      else toast.success(t('aboutLatest'));
    } catch (error: any) {
      console.error('Failed to check for updates:', error);
      toast.error(t('aboutUpdateError'), {
        description: error?.message || 'Unknown error',
      });
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="scrollbar-slim max-h-[75vh] overflow-y-auto pr-1">
      <div className="flex items-center gap-2.5">
        <Mark className="h-7 w-7 text-brand" />
        <div className="flex min-w-0 items-baseline gap-2">
          <Wordmark className="text-xl" />
          <span className="readout text-2xs text-ink-faint">v{currentVersion}</span>
        </div>
      </div>

      <p className="mt-3 max-w-[52ch] text-md leading-relaxed text-ink-muted">
        {t('aboutTagline')}
      </p>

      <dl className="mt-5 divide-y divide-line border-y border-line">
        {facts.map(([term, detail]) => (
          <div key={term} className="flex gap-4 py-2">
            <dt className="w-28 shrink-0 text-sm font-medium text-ink">{term}</dt>
            <dd className="text-sm leading-relaxed text-ink-muted">{detail}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button
          onClick={handleCheckForUpdates}
          disabled={isChecking}
          variant="outline"
          size="sm"
        >
          {isChecking ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <RefreshCw aria-hidden />
          )}
          {isChecking ? t('aboutChecking') : t('aboutCheckUpdates')}
        </Button>
        {updateInfo?.available && (
          <span className="text-sm text-brand">v{updateInfo.version}</span>
        )}
      </div>

      <div className="mt-6 border-t border-ink-faint/15 pt-5">
        <ConsoleToggle />
      </div>

      <div className="mt-5 space-y-2 border-t border-ink-faint/15 pt-4 text-xs leading-relaxed text-ink-faint">
        <p>
          <span className="font-medium text-ink">NoteFlow</span> {t('aboutMaintainedBy')}{' '}
          <button
            onClick={() =>
              invoke('open_external_url', {
                url: 'https://github.com/gintingism/NoteFlow',
              }).catch(console.error)
            }
            className="font-semibold text-ink underline underline-offset-2 transition-colors duration-fast hover:text-brand"
          >
            Bonifasius Toto Neguisa Ginting (@gintingism)
          </button>{' '}
          {t('aboutUnderLicense')}
        </p>
      </div>

      <UpdateDialog
        open={showUpdateDialog}
        onOpenChange={setShowUpdateDialog}
        updateInfo={updateInfo}
      />
    </div>
  );
}
