interface VoidLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function VoidLogo({ size = 28, showWordmark = true, className = '' }: VoidLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer precision ring */}
        <circle cx="18" cy="18" r="14.5" stroke="#252B34" strokeWidth="1.25" />
        {/* Primary monochrome aperture */}
        <circle cx="18" cy="18" r="11" stroke="#F4F6F8" strokeWidth="1.75" />
        {/* Subtle electric blue aperture arc */}
        <path
          d="M18 7 A11 11 0 0 1 29 18"
          stroke="#4C8DFF"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        {/* Inner obsidian void */}
        <circle cx="18" cy="18" r="5" fill="#08090B" stroke="#C8D0DB" strokeWidth="1.2" />
        {/* Center focal point */}
        <circle cx="18" cy="18" r="1.4" fill="#F4F6F8" />
      </svg>
      {showWordmark && (
        <span className="flex items-baseline gap-1.5">
          <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-[0.14em] text-[var(--void-fg)]">
            VOID
          </span>
          <span className="hidden sm:inline text-[11px] font-medium tracking-[0.18em] text-[var(--void-fg-muted)] uppercase">
            Media
          </span>
        </span>
      )}
    </span>
  );
}
