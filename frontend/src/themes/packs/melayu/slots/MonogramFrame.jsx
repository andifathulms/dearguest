// Melayu monogram frame: the photo frame's oval in a gold-thread line, doubled like the
// tekat band's cord, with a bunga cengkih (the four-petalled clove flower of the
// embroidery) at each of its four points, drawn in code (gold via currentColor).
// The initials are live text in the centre.
const CENGKIH = 'M0-4.2c1.3 1.3 1.3 2.9 0 4.2-1.3-1.3-1.3-2.9 0-4.2zM0 4.2c-1.3-1.3-1.3-2.9 0-4.2 1.3 1.3 1.3 2.9 0 4.2zM-4.2 0c1.3-1.3 2.9-1.3 4.2 0-1.3 1.3-2.9 1.3-4.2 0zM4.2 0c-1.3 1.3-2.9 1.3-4.2 0 1.3-1.3 2.9-1.3 4.2 0z'

export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1">
        <ellipse cx="50" cy="50" rx="40" ry="45" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="35" ry="40" vectorEffect="non-scaling-stroke" opacity="0.5" strokeDasharray="1.5 2.5" />
        <g fill="currentColor" stroke="none">
          <path d={CENGKIH} transform="translate(50 5)" />
          <path d={CENGKIH} transform="translate(50 95)" />
          <path d={CENGKIH} transform="translate(10 50)" />
          <path d={CENGKIH} transform="translate(90 50)" />
        </g>
      </svg>
    </span>
  )
}
