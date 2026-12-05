// Jogja monogram frame: a round frame of the pendopo's gold lines, a fine ring of small melati buds
// between two rims, and four kenanga-leaf points at the quarters, drawn in code (gold via
// currentColor). The initials are live text in the centre. The painted wreath replaces it where
// the pack has one.
const N = 20

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
        <circle cx="50" cy="50" r="36" vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="50" r="28" vectorEffect="non-scaling-stroke" opacity="0.6" />
        <g opacity="0.85">
          {Array.from({ length: N }, (_, i) => (
            <ellipse key={i} cx="50" cy="18" rx="1.5" ry="2.6" transform={`rotate(${(360 / N) * i} 50 50)`} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g fill="currentColor" stroke="none">
          {[0, 90, 180, 270].map(a => (
            <path key={a} d="M50 3c1.8 2.2 1.8 4.6 0 7-1.8-2.4-1.8-4.8 0-7z" transform={`rotate(${a} 50 50)`} />
          ))}
        </g>
      </svg>
    </span>
  )
}
