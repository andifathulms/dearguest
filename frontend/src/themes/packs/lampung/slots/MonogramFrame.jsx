// Lampung monogram frame: a round gold frame ringed with the tall triangles of the tapis's couched
// border (the "points" that also crown the siger), a fine inner rim, and a small diamond at each
// quarter, drawn in code (gold via currentColor). The initials are live text in the centre. The
// painted wreath replaces it where the pack has one.
const N = 28

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
        <circle cx="50" cy="50" r="33" vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="50" r="29.5" vectorEffect="non-scaling-stroke" opacity="0.55" />
        <g opacity="0.85">
          {Array.from({ length: N }, (_, i) => (
            <path key={i} d="M47.8 17 50 9.5l2.2 7.5" transform={`rotate(${(360 / N) * i} 50 50)`} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g fill="currentColor" stroke="none">
          {[0, 90, 180, 270].map(a => (
            <path key={a} d="M50 2.5l2.4 3-2.4 3-2.4-3z" transform={`rotate(${a} 50 50)`} />
          ))}
        </g>
      </svg>
    </span>
  )
}
