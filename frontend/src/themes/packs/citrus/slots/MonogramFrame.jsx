// Citrus monogram frame: the photo frame's oval drawn as two slender citrus twigs that rise from
// a small cluster of leaves at the bottom and meet at the top under a five-petalled orange blossom,
// in code (leaf green via currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M48 93C25 91 9 73 9 50S26 11 45 8" vectorEffect="non-scaling-stroke" />
        <path d="M52 93c23-2 39-20 39-43S74 11 55 8" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none" opacity="0.55">
          <path d="M12 68c-4.5-1-7.5-4.4-8-8.6 4.3 1 7.4 4.3 8 8.6zM88 68c4.5-1 7.5-4.4 8-8.6-4.3 1-7.4 4.3-8 8.6z" />
          <path d="M12 32c-4.5 1-7.5 4.4-8 8.6 4.3-1 7.4-4.3 8-8.6zM88 32c4.5 1 7.5 4.4 8 8.6-4.3-1-7.4-4.3-8-8.6z" />
        </g>
        <g fill="currentColor" stroke="none">
          <g transform="translate(50 6)">
            <ellipse cx="0" cy="-2.6" rx="1.1" ry="2.2" />
            <ellipse cx="0" cy="-2.6" rx="1.1" ry="2.2" transform="rotate(72)" />
            <ellipse cx="0" cy="-2.6" rx="1.1" ry="2.2" transform="rotate(144)" />
            <ellipse cx="0" cy="-2.6" rx="1.1" ry="2.2" transform="rotate(216)" />
            <ellipse cx="0" cy="-2.6" rx="1.1" ry="2.2" transform="rotate(288)" />
          </g>
          <path d="M50 97.5c-1.8-2.6-5-3.6-7.6-2.8 1.7 2.7 4.9 3.7 7.6 2.8zM50 97.5c1.8-2.6 5-3.6 7.6-2.8-1.7 2.7-4.9 3.7-7.6 2.8z" opacity="0.8" />
        </g>
      </svg>
    </span>
  )
}
