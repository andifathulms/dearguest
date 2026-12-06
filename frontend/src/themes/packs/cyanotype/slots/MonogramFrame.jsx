// Cyanotype monogram frame: the round print tag's ring, drawn as a fine circle with a fainter one outside it, and a small
// Queen Anne's lace umbel printed at the foot, in code (Prussian blue via currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="50" cy="50" r="44" strokeWidth="0.8" opacity="0.35" vectorEffect="non-scaling-stroke" />
        <circle cx="50" cy="50" r="40.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <path d="M50.00 95.00L42.54 92.10M50.00 95.00L43.45 90.41M50.00 95.00L44.72 88.99M50.00 95.00L46.31 87.90M50.00 95.00L48.10 87.23M50.00 95.00L50.00 87.00M50.00 95.00L51.90 87.23M50.00 95.00L53.69 87.90M50.00 95.00L55.28 88.99M50.00 95.00L56.55 90.41M50.00 95.00L57.46 92.10" strokeWidth="0.6" opacity="0.8" />
        <g fill="currentColor" stroke="none"><circle cx="42.54" cy="92.10" r="0.9" /><circle cx="43.45" cy="90.41" r="0.9" /><circle cx="44.72" cy="88.99" r="0.9" /><circle cx="46.31" cy="87.90" r="0.9" /><circle cx="48.10" cy="87.23" r="0.9" /><circle cx="50.00" cy="87.00" r="0.9" /><circle cx="51.90" cy="87.23" r="0.9" /><circle cx="53.69" cy="87.90" r="0.9" /><circle cx="55.28" cy="88.99" r="0.9" /><circle cx="56.55" cy="90.41" r="0.9" /><circle cx="57.46" cy="92.10" r="0.9" /></g>
      </svg>
    </span>
  )
}
