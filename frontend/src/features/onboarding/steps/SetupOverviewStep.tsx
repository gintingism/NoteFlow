import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { Button } from '@ui/button';
import { OnboardingContainer } from '@features/onboarding/OnboardingContainer';
import { useOnboarding } from '@core/providers/OnboardingContext';
import { useLocale } from '@core/providers/LocaleContext';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@ui/tooltip";

export function SetupOverviewStep() {
  const { goNext } = useOnboarding();
  const { t } = useLocale();
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    const checkPlatform = async () => {
      try {
        const { platform } = await import('@tauri-apps/plugin-os');
        setIsMac(platform() === 'macos');
      } catch (e) {
        setIsMac(navigator.userAgent.includes('Mac'));
      }
    };
    checkPlatform();
  }, []);

  const steps = [
    {
      number: 1,
      type: 'transcription',
      title: t('onbStep1Title'),
    },
    {
      number: 2,
      type: 'summarization',
      title: t('onbStep2Title'),
    },
  ];

  const handleContinue = () => {
    goNext();
  };

  return (
    <OnboardingContainer
      title={t('onbOverviewTitle')}
      description={t('onbOverviewDesc')}
      step={2}
      totalSteps={isMac ? 4 : 3}
    >
      <div className="flex flex-col items-center space-y-10">
        {/* Steps Card */}
        <div className="w-full max-w-md bg-elevated rounded-lg border border-line p-4">
          <div className="space-y-4">
            {steps.map((step, idx) => {
              return (
                <div
                  key={step.number}
                  className={`flex items-start gap-4 p-1`}
                >
                  <div className="flex-1 ml-1">
                    <h3 className="font-medium text-ink flex items-center gap-2">
                        {step.title}

                        {step.type === "summarization" && (
                            <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                <button className="text-ink-faint hover:text-ink-muted">
                                    <Info className="w-4 h-4" />
                                </button>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs text-sm">
                                {t('onbProviderTip')}
                                </TooltipContent>
                            </Tooltip>
                            </TooltipProvider>
                        )}
                        </h3>
                  </div>
                </div>
              );
            })}
          </div>
        </div>


        {/* CTA Section */}
        <div className="w-full max-w-xs space-y-4">
          <Button
            onClick={handleContinue}
            className="w-full h-11 bg-ink hover:bg-ink/90 text-canvas"
          >
            {t('onbLetsGo')}
          </Button>
          <div className="text-center">
            <a
              href="https://github.com/gintingism/NoteFlow/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-ink-muted hover:underline"
            >
              {t('onbReportIssue')}
            </a>
          </div>
        </div>
      </div>
    </OnboardingContainer>
  );
}
