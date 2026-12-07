// Endek monogram frame: a fine ring with a fainter one outside it, small ikat lozenges set round it, and a soft-edged
// endek lozenge (a diamond inside a fainter one, a dot at its heart) at the foot, in code (endek maroon via
// currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="50" cy="50" rx="44" ry="46" strokeWidth="0.8" opacity="0.35" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="40.5" ry="42.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none" opacity="0.5"><path d="M50.00 2.50l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M65.05 5.27l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M78.28 13.26l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M88.11 25.50l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M93.33 40.51l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M93.33 56.49l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M88.11 71.50l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M78.28 83.74l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M21.72 83.74l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M11.89 71.50l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M6.67 56.49l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M6.67 40.51l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M11.89 25.50l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M21.72 13.26l1.5 1.5-1.5 1.5-1.5-1.5z" /><path d="M34.95 5.27l1.5 1.5-1.5 1.5-1.5-1.5z" /></g>
        <circle cx="50" cy="91" r="8.5" fill="var(--dg-bg, #f2ead7)" stroke="none" />
        <path d="M50 83l8 8-8 8-8-8z" strokeWidth="0.7" opacity="0.45" />
        <path d="M50 86l5 5-5 5-5-5z" strokeWidth="0.9" />
        <circle cx="50" cy="91" r="1.3" fill="currentColor" stroke="none" />
      </svg>
    </span>
  )
}
