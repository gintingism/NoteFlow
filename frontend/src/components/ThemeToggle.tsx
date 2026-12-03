'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui/tooltip';
import { useTheme, type Theme } from '@core/lib/theme';
import { useLocale, type TranslationKey } from '@core/providers/LocaleContext';
import { cn } from '@core/lib/utils';

const OPTIONS: { value: Theme; labelKey: TranslationKey; Icon: typeof Sun }[] = [
  { value: 'light', labelKey: 'themeLight', Icon: Sun },
  { value: 'dark', labelKey: 'themeDark', Icon: Moon },
  { value: 'system', labelKey: 'themeSystem', Icon: Monitor },
];

/** Segmented control. Used in Settings, where there is room to name the options. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const { t } = useLocale();

  return (
    <div
      role="radiogroup"
      aria-label={t('appearance')}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-md border border-line bg-sunken p-0.5',
        className
      )}
    >
      {OPTIONS.map(({ value, labelKey, Icon }) => {
        const active = theme === value;
        const label = t(labelKey);
        return (
          <button
            key={value}
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={cn(
              'flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-sm font-medium',
              'transition-colors duration-fast',
              active
                ? 'bg-elevated text-ink shadow-pop'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Icon button that cycles light -> dark -> system in the navigation rail. */
export function ThemeToggleButton({
  showLabel = false,
  className,
}: {
  showLabel?: boolean;
  className?: string;
}) {
  const { theme, setTheme } = useTheme();
  const { t } = useLocale();
  const current = OPTIONS.find((o) => o.value === theme) ?? OPTIONS[2];
  const next = OPTIONS[(OPTIONS.indexOf(current) + 1) % OPTIONS.length];
  const { Icon } = current;
  const currentLabel = t(current.labelKey);
  const nextLabel = t(next.labelKey);

  const button = (
    <button
      onClick={() => setTheme(next.value)}
      aria-label={`${t('themePrefix')}: ${currentLabel} -> ${nextLabel}`}
      className={cn(
        'flex items-center rounded-md text-ink-muted transition-colors duration-fast',
        'hover:bg-ink/5 hover:text-ink active:bg-ink/10',
        showLabel ? 'h-8 w-full gap-2 px-2 text-sm' : 'h-8 w-8 justify-center',
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      {showLabel && <span>{currentLabel}</span>}
    </button>
  );

  if (showLabel) return button;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">
        {t('themePrefix')}: {currentLabel}
      </TooltipContent>
    </Tooltip>
  );
}
