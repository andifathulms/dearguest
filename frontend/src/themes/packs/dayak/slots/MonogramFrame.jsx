// Dayak monogram frame: a round hoop like the painted rattan ring, its upper half drawn
// as two lines with a pair of carved-scroll curls at the top, and a short bead strand
// hanging from the foot, drawn in code (currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1">
        <circle cx="50" cy="48" r="36" vectorEffect="non-scaling-stroke" />
        <path d="M19.5 44a31 31 0 0 1 61 0" vectorEffect="non-scaling-stroke" opacity="0.4" />
        <path d="M50 12c-5-.4-8.6 2-8.6 5.2s2.6 4.6 5 4.4 3.4-2 3-3.6M50 12c5-.4 8.6 2 8.6 5.2s-2.6 4.6-5 4.4-3.4-2-3-3.6" vectorEffect="non-scaling-stroke" opacity="0.9" />
        <path d="M50 84v8" vectorEffect="non-scaling-stroke" opacity="0.6" />
        <circle cx="50" cy="94" r="1.6" fill="currentColor" stroke="none" opacity="0.8" />
        <circle cx="45.5" cy="88" r="1.1" fill="currentColor" stroke="none" opacity="0.6" />
        <circle cx="54.5" cy="88" r="1.1" fill="currentColor" stroke="none" opacity="0.6" />
      </svg>
    </span>
  )
}
