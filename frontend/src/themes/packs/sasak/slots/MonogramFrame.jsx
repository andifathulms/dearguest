// Sasak monogram frame: the songket's lozenge set in a square, as a woven medallion, with a
// small stepped lozenge at each point and a band of zigzag inside, drawn in code (songket red
// via currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="miter">
        <rect x="8" y="8" width="84" height="84" vectorEffect="non-scaling-stroke" opacity="0.55" />
        <path d="M50 6L94 50 50 94 6 50z" vectorEffect="non-scaling-stroke" />
        <path d="M50 14L86 50 50 86 14 50z" vectorEffect="non-scaling-stroke" opacity="0.5" strokeDasharray="3 2" />
        <g fill="currentColor" stroke="none">
          <path d="M50 1l4 4-4 4-4-4z" />
          <path d="M50 91l4 4-4 4-4-4z" />
          <path d="M1 50l4-4 4 4-4 4z" />
          <path d="M91 50l4-4 4 4-4 4z" />
        </g>
      </svg>
    </span>
  )
}
