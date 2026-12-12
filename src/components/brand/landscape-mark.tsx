import { useId } from "react";

type LandscapeMarkProps = {
  /** Tailwind size classes, e.g. "size-18 md:size-30". */
  className?: string;
};

/**
 * The round sky-and-hills mark (logo, sign-in, avatars). Decorative: always next
 * to the brand name or a person's name, so it is hidden from screen readers.
 * Colours come from the --color-illo-* tokens; dark mode switches to dusk.
 */
export function LandscapeMark({ className = "size-10" }: LandscapeMarkProps) {
  const clipId = `suwata-disc-${useId().replace(/:/g, "")}`;

  return (
    <svg viewBox="0 0 240 240" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <defs>
        <clipPath id={clipId}>
          <circle cx="120" cy="120" r="120" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="240" height="240" fill="var(--color-illo-sky)" />
        <circle cx="186" cy="58" r="7" fill="var(--color-illo-star)" style={{ opacity: "var(--illo-star-opacity)" }} />
        <g fill="var(--color-illo-cloud)">
          <rect x="70" y="68" width="96" height="30" rx="15" />
          <circle cx="104" cy="66" r="24" />
          <circle cx="136" cy="74" r="18" />
        </g>
        <path d="M-10 168 C 50 128, 120 136, 250 158 V 250 H -10 Z" fill="var(--color-illo-hill-back)" />
        <path d="M-10 206 C 70 160, 170 168, 250 196 V 250 H -10 Z" fill="var(--color-illo-hill-front)" />
      </g>
    </svg>
  );
}
