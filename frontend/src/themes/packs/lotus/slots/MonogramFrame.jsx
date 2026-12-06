// Lotus monogram frame: the photo frame's near-round opening drawn as two reed stems that rise
// from a small lily pad at the bottom and meet at the top under a closed lotus bud, in code
// (lily blue via currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M50 92C26 91 9 74 9 51S26 11 46 9" vectorEffect="non-scaling-stroke" />
        <path d="M50 92c24-1 41-18 41-41S74 11 54 9" vectorEffect="non-scaling-stroke" />
        <path d="M16 72c-4-1-7-4-8-8M84 72c4-1 7-4 8-8M13 34c-4-1-7-4-8-8M87 34c4-1 7-4 8-8" vectorEffect="non-scaling-stroke" opacity="0.5" />
        <g fill="currentColor" stroke="none">
          <path d="M50 1.5c-2 2.2-3 4.5-3 6.6 0 1.7 1.3 2.9 3 2.9s3-1.2 3-2.9c0-2.1-1-4.4-3-6.6z" />
          <path d="M50 99c6 0 10.5-1.9 10.5-4.4 0-.9-.6-1.6-1.5-2.1l-8.4 4 .8-5.7-1.4-.1c-6 0-10.5 1.9-10.5 4.3S44 99 50 99z" opacity="0.8" />
        </g>
      </svg>
    </span>
  )
}
