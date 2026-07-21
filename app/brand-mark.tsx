/** Two overlapping rings — people / plans coming together. */
export function BrandMark({ size = 22, className = "brand-mark" }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden
    >
      <circle cx="10.2" cy="14" r="7.4" stroke="currentColor" strokeWidth="2.35" />
      <circle cx="17.8" cy="14" r="7.4" stroke="currentColor" strokeWidth="2.35" />
    </svg>
  );
}
