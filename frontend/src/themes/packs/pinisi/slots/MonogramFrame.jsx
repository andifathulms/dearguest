// Pinisi monogram frame: the photo frame's clipped-corner shape (a tall octagon) in a
// silver line, with a twisted-rope inner border and a pearl at each clipped corner,
// drawn in code (silver via currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1">
        <path d="M22 4h56l18 18v56L78 96H22L4 78V22z" vectorEffect="non-scaling-stroke" />
        <path d="M25 11h50l14 14v50L75 89H25L11 75V25z" vectorEffect="non-scaling-stroke" opacity="0.5" strokeDasharray="2 2.5" />
        <g fill="currentColor" stroke="none">
          <circle cx="13" cy="13" r="2.4" />
          <circle cx="87" cy="13" r="2.4" />
          <circle cx="87" cy="87" r="2.4" />
          <circle cx="13" cy="87" r="2.4" />
        </g>
      </svg>
    </span>
  )
}
