// Washi monogram frame: the photo frame's oval drawn as one brush ring left open at the top right,
// where a short pine tuft breaks it, with a small plain square at the foot, in code (currentColor).
// The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
        <path d="M70 12C62 7 55 6 50 6 26 6 9 26 9 50s17 44 41 44 41-20 41-44c0-11-4-21-10-29" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
        <path d="M78 15l-6-8M78 15l-9-4M78 15l-10 1M78 15l-7 6M78 15l1-10" strokeWidth="0.9" opacity="0.7" vectorEffect="non-scaling-stroke" />
        <rect x="47" y="91" width="6" height="6" fill="currentColor" stroke="none" />
      </svg>
    </span>
  )
}
