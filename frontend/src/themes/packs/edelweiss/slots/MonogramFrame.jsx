// Edelweiss monogram frame: the photo ring's silver oval drawn as two slender grass stems that rise
// from a small rock at the bottom and meet at the top under a felted edelweiss star, in code (crimson
// via currentColor). The initials are live text in the centre.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M47 91C25 89 9 72 9 50S26 12 45 10" vectorEffect="non-scaling-stroke" />
        <path d="M53 91c22-2 38-19 38-41S74 12 55 10" vectorEffect="non-scaling-stroke" />
        <path d="M12 34l-5-3M12 40l-6-1M88 34l5-3M88 40l6-1" vectorEffect="non-scaling-stroke" opacity="0.5" />
        <g fill="currentColor" stroke="none">
          <ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(0.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(40.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(80.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(120.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(160.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(200.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(240.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(280.0 50 6.5)" /><ellipse cx="50" cy="2.9" rx="1.1" ry="3.6" transform="rotate(320.0 50 6.5)" />
          <path d="M39 97c1.5-3.8 5.6-6 11-6s9.5 2.2 11 6z" opacity="0.7" />
        </g>
      </svg>
    </span>
  )
}
