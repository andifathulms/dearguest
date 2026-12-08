// Deco monogram frame: the photo frame's oval, drawn in code as a double gold line with a row of small pearls between
// the two rims and a small fan of engraved rays rising from a stepped plinth at its foot (champagne via
// currentColor). The initials are live text.
const PEARLS = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2 - Math.PI / 2
  return [50 + Math.cos(a) * 38.5, 50 + Math.sin(a) * 41]
}).filter(([, y]) => y < 84)
const RAYS = Array.from({ length: 7 }, (_, i) => {
  const a = Math.PI + (Math.PI * (i + 1)) / 8
  return `M50 13L${(50 + Math.cos(a) * 8).toFixed(2)} ${(13 + Math.sin(a) * 8).toFixed(2)}`
}).join('')

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
        <ellipse cx="50" cy="50" rx="42" ry="44.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="35" ry="37.5" strokeWidth="0.8" opacity="0.8" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none" opacity="0.7">{PEARLS.map(([x, y], i) => <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r="0.9" />)}</g>
        <path d="M41 13A9 9 0 0 1 59 13z" fill="currentColor" stroke="none" opacity="0.9" />
        <path d={RAYS} stroke="#10221d" strokeWidth="0.5" opacity="0.6" vectorEffect="non-scaling-stroke" />
        <path d="M44 90h12v3h4v3H40v-3h4z" fill="currentColor" stroke="none" opacity="0.85" />
      </svg>
    </span>
  )
}
