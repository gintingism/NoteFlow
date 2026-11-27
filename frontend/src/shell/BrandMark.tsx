import React from 'react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@ui/dialog';
import { VisuallyHidden } from '@ui/visually-hidden';
import { About } from './AboutDialog';
import { cn } from '@core/lib/utils';

/**
 * NoteFlow Warm Editorial brand mark: two architectural note columns bridged by
 * a terracotta acoustic-flow ribbon and a top-right live signal dot.
 */
export function Mark({
  live = false,
  className,
}: {
  live?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('h-5 w-5', className)}
    >
      <rect x="4.2" y="4.5" width="3.3" height="15" rx="1.65" className="fill-ink" />
      <rect x="16.5" y="10.8" width="3.3" height="8.7" rx="1.65" className="fill-ink" />
      <path
        d="M5.85 6.15 C10.4 6.15, 13.6 17.85, 18.15 17.85"
        strokeWidth={3.3}
        strokeLinecap="round"
        className="stroke-brand"
      />
      <circle
        cx={18.15}
        cy={6.15}
        r={1.95}
        className={cn(live ? 'fill-danger animate-live' : 'fill-brand')}
        style={{ transformOrigin: '18.15px 6.15px' }}
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'font-serif text-[1.0625rem] font-semibold tracking-[-0.02em] text-ink whitespace-nowrap',
        className
      )}
    >
      NoteFlow
    </span>
  );
}

interface LogoProps {
  isCollapsed: boolean;
  live?: boolean;
}

/** Brand lockup in the navigation rail. Opens About dialog. */
const Logo = React.forwardRef<HTMLButtonElement, LogoProps>(
  ({ isCollapsed, live = false }, ref) => (
    <Dialog aria-describedby={undefined}>
      <DialogTrigger asChild>
        <button
          ref={ref}
          title="About NoteFlow"
          className={cn(
            'group flex items-center rounded-md text-ink transition-colors duration-fast',
            'hover:bg-ink/5 active:bg-ink/10',
            isCollapsed ? 'h-8 w-8 justify-center' : 'h-8 w-full gap-2 px-gutter'
          )}
        >
          <Mark live={live} className="h-[18px] w-[18px] shrink-0" />
          {!isCollapsed && <Wordmark />}
          <VisuallyHidden>About NoteFlow</VisuallyHidden>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <VisuallyHidden>
          <DialogTitle>About NoteFlow</DialogTitle>
        </VisuallyHidden>
        <About />
      </DialogContent>
    </Dialog>
  )
);

Logo.displayName = 'Logo';

export default Logo;
