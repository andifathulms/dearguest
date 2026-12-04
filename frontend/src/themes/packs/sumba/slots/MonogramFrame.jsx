// Sumba monogram frame: a square of ikat band, like the border of a hinggi, with a stepped
// lozenge at each corner and a short fringe hanging below, drawn in code (kombu via
// currentColor). The initials are live text in the centre. The painted wreath replaces it
// where the pack has one.
const FRINGE = [30, 36, 42, 48, 54, 60, 66, 72]

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
        <rect x="12" y="10" width="76" height="76" vectorEffect="non-scaling-stroke" />
        <rect x="17" y="15" width="66" height="66" vectorEffect="non-scaling-stroke" opacity="0.55" strokeDasharray="2 2.5" />
        {[[12, 10], [88, 10], [12, 86], [88, 86]].map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y - 5}l5 5-5 5-5-5z`} fill="currentColor" stroke="none" />
        ))}
        <g opacity="0.8">
          {FRINGE.map(x => <path key={x} d={`M${x} 86v8`} vectorEffect="non-scaling-stroke" />)}
        </g>
      </svg>
    </span>
  )
}
