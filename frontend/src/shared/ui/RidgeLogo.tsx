import React from 'react';
import { cn } from 'cn';

interface RidgeLogoProps {
  compact?: boolean;
  className?: string;
}

export const RidgeLogo: React.FC<RidgeLogoProps> = ({ compact = false, className }) => {
  return (
    <div className={cn('flex items-center justify-center gap-2.5 select-none', className)}>
      <img
        src="/ridge-192.png"
        alt="RIDGE"
        className="size-7 shrink-0 rounded-md object-cover"
      />
      {!compact && (
        <span className="text-sm font-semibold tracking-wider text-foreground group-data-[collapsible=icon]:hidden">
          RIDGE
        </span>
      )}
    </div>
  );
};
