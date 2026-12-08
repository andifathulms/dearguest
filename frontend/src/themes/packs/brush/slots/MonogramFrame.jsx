// Brush monogram frame: the photo frame's ring of short brush strokes, drawn in code as eight broad tapered dabs
// round an oval with a gap between each, a fine pooled-rim line inside, and one dried grass stem leaning across the
// lower left (terracotta via currentColor). The initials are live text.
const DABS = Array.from({ length: 8 }, (_, i) => {
  const a0 = (i / 8) * Math.PI * 2 + 0.12
  const a1 = a0 + (Math.PI * 2) / 8 - 0.22
  const p = (a, r) => `${(50 + Math.cos(a) * r * 0.96).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`
  const am = (a0 + a1) / 2
  return `M${p(a0, 42.5)}Q${p(am, 47.5)} ${p(a1, 43.5)}L${p(a1 + 0.06, 41)}Q${p(am, 37.5)} ${p(a0, 40)}z`
})

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="currentColor" stroke="none">
        <g opacity="0.42">{DABS.map((d, i) => <path key={i} d={d} opacity={i % 3 === 0 ? 1 : 0.7} />)}</g>
        <ellipse cx="50" cy="50" rx="36.5" ry="38" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.6" vectorEffect="non-scaling-stroke" />
        <g opacity="0.8">
          <path d="M14 92Q22 78 31 70" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d="M31 70Q34.5 66 37 67.2Q34 69.5 31 70z" /><path d="M29 72.4Q31 67.6 34.2 67.4Q32.4 71 29 72.4z" /><path d="M32.6 69.2Q36.8 67.6 38.6 69.6Q35.4 71 32.6 69.2z" />
        </g>
        <path d="M78.6 18.8l1.6-.9 1.3.7.4 1.4-1.1 1-1.7-.2-.8-1z" opacity="0.9" />
      </svg>
    </span>
  )
}
