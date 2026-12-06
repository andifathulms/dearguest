// Papercut monogram frame: the photo ring's three stacked card ovals, drawn as three fine lines a step apart,
// with a small five-petal paper flower at the foot, in code (rosewood via currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
        <ellipse cx="50" cy="50" rx="44" ry="46" strokeWidth="0.9" opacity="0.4" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="41" ry="43" strokeWidth="1" opacity="0.65" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="38" ry="40" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none">
          <g opacity="0.45"><circle cx="50.0" cy="88.4" r="2.9" /><circle cx="54.4" cy="91.6" r="2.9" /><circle cx="52.7" cy="96.7" r="2.9" /><circle cx="47.3" cy="96.7" r="2.9" /><circle cx="45.6" cy="91.6" r="2.9" /></g>
          <circle cx="50" cy="93" r="2" />
        </g>
      </svg>
    </span>
  )
}
