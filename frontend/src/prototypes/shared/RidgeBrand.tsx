import React from 'react';
import { cn } from '@/lib/utils';

interface RidgeLogoProps {
  variant?: 'topo' | 'crux';
  className?: string;
  compact?: boolean;
}

export const RidgeLogo: React.FC<RidgeLogoProps> = ({ variant = 'topo', className, compact = false }) => {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center shrink-0',
          variant === 'topo'
            ? 'h-8 w-8 rounded-[5px] border border-[var(--border)] bg-[var(--card)]'
            : 'h-8 w-8 rounded-[2px] bg-[#151515] dark:bg-[#F4F2ED] text-[#F4F2ED] dark:text-[#151515]'
        )}
      >
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
          {/* Stylized dual mountain ridge crest */}
          <path
            d="M3 21L10.5 9.5L15 16L19.5 7.5L25 21"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <circle cx="19.5" cy="7.5" r="2.2" fill="#F2643B" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'font-bold tracking-[0.16em] text-sm',
                variant === 'crux' ? 'font-crux-display text-base tracking-[0.14em]' : 'font-topo-display'
              )}
            >
              RIDGE
            </span>
          </div>
          <span className="text-[9px] font-mono-tech uppercase tracking-[0.14em] text-[var(--muted-foreground)] mt-0.5">
            TRAIN · CLIMB · RECOVER
          </span>
        </div>
      )}
    </div>
  );
};
