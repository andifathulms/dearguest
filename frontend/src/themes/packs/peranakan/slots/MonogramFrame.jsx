// Peranakan monogram frame: a round medallion set in a square of fretwork, like a panel of
// a carved screen, with the tegel's four-petal flower in each corner, drawn in code (gold
// via currentColor). The initials are live text in the centre.
const PETALS = 'M0-3.4a1.3 2.1 0 1 0 .01 0zM0 3.4a1.3 2.1 0 1 0 .01 0z'

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="square">
        <rect x="5" y="5" width="90" height="90" vectorEffect="non-scaling-stroke" />
        <path d="M5 20h8v-7h7V5M95 20h-8v-7h-7V5M5 80h8v7h7v8M95 80h-8v7h-7v8" vectorEffect="non-scaling-stroke" opacity="0.7" />
        <circle cx="50" cy="50" r="36" vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="50" r="31.5" vectorEffect="non-scaling-stroke" opacity="0.5" strokeDasharray="1.5 2.5" />
        <g fill="currentColor" stroke="none">
          {[[13, 13], [87, 13], [13, 87], [87, 87]].map(([x, y]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <path d={PETALS} />
              <path d={PETALS} transform="rotate(90)" />
            </g>
          ))}
        </g>
      </svg>
    </span>
  )
}
