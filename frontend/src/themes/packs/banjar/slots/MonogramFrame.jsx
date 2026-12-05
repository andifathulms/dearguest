// Banjar monogram frame: a round gold medallion edged with a ring of small triangles, like the
// zigzag bands of the sasirangan and the opening's medallion, drawn in code (gold via
// currentColor). The initials are live text in the centre. The painted wreath replaces it
// where the pack has one.
const N = 24

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
        <circle cx="50" cy="50" r="34" vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="50" r="30.5" vectorEffect="non-scaling-stroke" opacity="0.5" strokeDasharray="1 2.4" />
        <g opacity="0.85">
          {Array.from({ length: N }, (_, i) => (
            <path key={i} d="M46.6 16 50 8.5l3.4 7.5" transform={`rotate(${(360 / N) * i} 50 50)`} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g fill="currentColor" stroke="none">
          {[0, 90, 180, 270].map(a => (
            <path key={a} d="M50 2.5l2.2 2.8-2.2 2.8-2.2-2.8z" transform={`rotate(${a + 45} 50 50)`} />
          ))}
        </g>
      </svg>
    </span>
  )
}
