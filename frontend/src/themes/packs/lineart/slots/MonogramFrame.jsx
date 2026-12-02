// Lineart monogram frame: the pack's drawn double-line rectangle, barely rounded, with
// one eucalyptus sprig of round leaves crossing its lower-right corner, drawn in code
// (currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1">
        <rect x="14" y="8" width="72" height="84" rx="1.5" vectorEffect="non-scaling-stroke" />
        <rect x="18.5" y="12.5" width="63" height="75" rx="1" vectorEffect="non-scaling-stroke" opacity="0.4" />
        <path d="M66 99c4-6 9-11 18-14.5" vectorEffect="non-scaling-stroke" opacity="0.75" />
        <circle cx="72" cy="91" r="3" vectorEffect="non-scaling-stroke" opacity="0.7" />
        <circle cx="78.5" cy="86" r="3.2" vectorEffect="non-scaling-stroke" opacity="0.7" />
        <circle cx="85.5" cy="85" r="2.6" vectorEffect="non-scaling-stroke" opacity="0.6" />
        <circle cx="68" cy="96.5" r="2.4" vectorEffect="non-scaling-stroke" opacity="0.6" />
      </svg>
    </span>
  )
}
