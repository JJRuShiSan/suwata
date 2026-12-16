/**
 * The Suwata logo: the owner's hand-drawn mark on its cream disc. Small sizes (navbar) use a
 * 128 px picture of it (~6 KB); large ones use the full SVG (public/brand/suwata-logo.svg,
 * ~140 KB, because it carries two embedded images).
 * Decorative: always shown next to the name "Suwata", so it is hidden from screen readers.
 */
export function SuwataLogo({ className = "size-9", large = false }: { className?: string; large?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static files, nothing to optimise
    <img
      src={large ? "/brand/suwata-logo.svg" : "/brand/suwata-logo-128.png"}
      alt=""
      width={large ? 288 : 128}
      height={large ? 288 : 128}
      className={`shrink-0 ${className}`}
    />
  );
}
