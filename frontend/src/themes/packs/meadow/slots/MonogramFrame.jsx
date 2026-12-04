// Meadow monogram frame: the photo frame's open oval drawn as two grass stems that rise
// from a small cosmos at the bottom and nearly meet at the top in two buds, in code
// (coral via currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M50 94C24 92 10 74 10 52S24 12 44 7" vectorEffect="non-scaling-stroke" />
        <path d="M50 94c26-2 40-20 40-42S76 12 56 7" vectorEffect="non-scaling-stroke" />
        <path d="M18 70c-5-2-8-6-9-11M82 70c5-2 8-6 9-11M14 38c-5 0-8-3-10-7M86 38c5 0 8-3 10-7" vectorEffect="non-scaling-stroke" opacity="0.55" />
        <g fill="currentColor" stroke="none">
          <ellipse cx="44" cy="6" rx="1.6" ry="2.6" transform="rotate(-30 44 6)" />
          <ellipse cx="56" cy="6" rx="1.6" ry="2.6" transform="rotate(30 56 6)" />
          <ellipse cx="50" cy="89" rx="1.8" ry="3" />
          <ellipse cx="50" cy="99" rx="1.8" ry="3" />
          <ellipse cx="45" cy="94" rx="3" ry="1.8" />
          <ellipse cx="55" cy="94" rx="3" ry="1.8" />
        </g>
        <circle cx="50" cy="94" r="1.6" fill="#efc75e" stroke="none" />
      </svg>
    </span>
  )
}
