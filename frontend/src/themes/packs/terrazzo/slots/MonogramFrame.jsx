// Terrazzo monogram frame: the photo frame's pill (a tall rounded rectangle with every corner
// equally rounded, never an arch) in a hairline, with a speckle of terrazzo chips and a small
// filled circle at its foot, drawn in code (terracotta via currentColor). The initials are live
// text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1">
        <rect x="14" y="4" width="72" height="92" rx="26" vectorEffect="non-scaling-stroke" />
        <rect x="20" y="10" width="60" height="80" rx="21" vectorEffect="non-scaling-stroke" opacity="0.4" />
        <g fill="currentColor" stroke="none">
          <circle cx="50" cy="96" r="3.2" />
          <path d="M22 26l2.4-1.6 1.2 2.4-2.6.6z" opacity="0.6" />
          <path d="M76 70l2.2.4-.6 2.4-2.2-1z" opacity="0.6" />
          <circle cx="78" cy="30" r="1.2" opacity="0.5" />
          <circle cx="23" cy="72" r="1.1" opacity="0.5" />
        </g>
      </svg>
    </span>
  )
}
