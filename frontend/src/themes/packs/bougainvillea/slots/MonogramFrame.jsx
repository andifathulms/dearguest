// Bougainvillea monogram frame: a fine oval like the photo ring's woven cane, drawn twice a step apart, with a trio
// of papery bracts at the foot and a small leaf either side, in code (fuchsia via currentColor). The initials are
// live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
        <ellipse cx="50" cy="50" rx="43" ry="45" strokeWidth="0.9" opacity="0.4" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="40" ry="42" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none">
          <g opacity="0.45"><path d="M44.00 92.50Q41.25 89.56 37.31 90.43Q40.07 93.38 44.00 92.50z" /><path d="M56.00 92.50Q59.93 93.38 62.69 90.43Q58.75 89.56 56.00 92.50z" /></g>
          <g opacity="0.6"><path d="M50.00 92.00C52.00 90.39 51.80 87.17 50.00 87.40C48.20 87.17 48.00 90.39 50.00 92.00z" /><path d="M50.00 92.00C50.39 94.54 53.28 95.97 53.98 94.30C55.08 92.86 52.39 91.07 50.00 92.00z" /><path d="M50.00 92.00C47.61 91.07 44.92 92.86 46.02 94.30C46.72 95.97 49.61 94.54 50.00 92.00z" /></g>
          <circle cx="50" cy="92" r="1.1" />
        </g>
      </svg>
    </span>
  )
}
