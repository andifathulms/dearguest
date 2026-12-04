// Fern monogram frame: the photo frame's open oval drawn as two fern fronds that rise from a
// small wood anemone at the bottom and curl into two fiddleheads that nearly meet at the top,
// in code (pale gold via currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M50 93C25 91 10 74 10 52S23 15 40 9c3-1 6 0 6 3s-3 4-4 2" vectorEffect="non-scaling-stroke" />
        <path d="M50 93c25-2 40-19 40-41S77 15 60 9c-3-1-6 0-6 3s3 4 4 2" vectorEffect="non-scaling-stroke" />
        <path d="M16 72l-6 1M12 62l-6-1M11 50l-6-2M13 38l-5-4M19 27l-3-5M27 18l-1-5M84 72l6 1M88 62l6-1M89 50l6-2M87 38l5-4M81 27l3-5M73 18l1-5" vectorEffect="non-scaling-stroke" opacity="0.55" />
        <g fill="currentColor" stroke="none">
          <ellipse cx="50" cy="88.6" rx="1.7" ry="2.8" />
          <ellipse cx="45.6" cy="92" rx="2.8" ry="1.7" transform="rotate(-18 45.6 92)" />
          <ellipse cx="54.4" cy="92" rx="2.8" ry="1.7" transform="rotate(18 54.4 92)" />
          <ellipse cx="47.2" cy="97" rx="1.7" ry="2.6" transform="rotate(35 47.2 97)" />
          <ellipse cx="52.8" cy="97" rx="1.7" ry="2.6" transform="rotate(-35 52.8 97)" />
        </g>
        <circle cx="50" cy="93" r="1.5" fill="#f3dfa2" stroke="none" />
      </svg>
    </span>
  )
}
