// Toraja monogram frame: a carved pa'ssura' square with a diamond inside it and a small
// spiral in each corner, the way the carving fills a panel, drawn in code (Toraja red via
// currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="square">
        <rect x="5" y="5" width="90" height="90" vectorEffect="non-scaling-stroke" />
        <rect x="10" y="10" width="80" height="80" vectorEffect="non-scaling-stroke" opacity="0.5" />
        <path d="M50 12L88 50 50 88 12 50z" vectorEffect="non-scaling-stroke" opacity="0.6" />
        {[[17, 17, 1], [83, 17, -1], [17, 83, -1], [83, 83, 1]].map(([x, y, s]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}m-4 0a4 4 0 1 1 4 4a2.2 2.2 0 1 1 -2.2 -2.2`} transform={s < 0 ? `rotate(90 ${x} ${y})` : undefined} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </span>
  )
}
