import React from 'react';

interface RidgeLogoProps {
  compact?: boolean;
  showTagline?: boolean;
}

/**
 * Standalone RIDGE brand mark using the approved brand palette
 * (#F2643B, #151515, #F4F2ED, #647D6D) strictly inside the SVG asset,
 * without altering surrounding shadcn/ui component styling.
 */
export const RidgeLogo: React.FC<RidgeLogoProps> = ({
  compact = false,
  showTagline = false,
}) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 rounded-md"
      >
        <rect width="28" height="28" rx="6" fill="#151515" />
        <path d="M4 21L10.5 10.5L15.5 16.5L19.5 11.5L24 21H4Z" fill="#647D6D" />
        <path d="M8.5 21L14.5 11.5L20.5 21H8.5Z" fill="#F4F2ED" />
        <circle cx="20.5" cy="7.5" r="2.2" fill="#F2643B" />
      </svg>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-wider text-foreground">RIDGE</span>
          {showTagline && (
            <span className="text-[10px] tracking-wide text-muted-foreground mt-0.5">
              TRAIN. CLIMB. RECOVER.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
