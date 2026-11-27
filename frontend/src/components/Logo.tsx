import React from 'react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog';
import { VisuallyHidden } from './ui/visually-hidden';
import { About } from './About';
import { cn } from '@/lib/utils';

/**
 * NoteFlow brand mark: A geometric "N" monogram on a 24x24 grid where the
 * top-right terminal doubles as the live recording signal dot.
 * Idle: brand olive/sage. Recording: signal red with live pulse.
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
      <path
        d="M5.5 18.5V5.5L18.5 18.5V11.2"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={18.5}
        cy={5.5}
        r={2.1}
        className={cn(live ? 'fill-danger animate-live' : 'fill-current')}
        style={{ transformOrigin: '18.5px 5.5px' }}
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'font-semibold tracking-[-0.018em] text-ink whitespace-nowrap',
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

/** Brand lockup in the rail. Opens About. */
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
            // Same hit box and same left axis as every other rail row: the mark
            // sits at 2×--rail-gutter and the wordmark where a route label does.
            isCollapsed ? 'h-8 w-8 justify-center' : 'h-8 w-full gap-2 px-gutter'
          )}
        >
          <Mark live={live} className="h-4 w-4 shrink-0 text-brand" />
          {!isCollapsed && <Wordmark className="text-base" />}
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
