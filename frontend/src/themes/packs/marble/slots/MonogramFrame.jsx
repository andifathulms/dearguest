// Marble monogram frame: an art-deco frame with stepped corners in a double gold line and a
// small fan at the top, drawn in code (gold via currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="square">
        <path d="M18 14h64v6h6v62h-6v6H18v-6h-6V20h6z" vectorEffect="non-scaling-stroke" />
        <path d="M22 19h56v5h5v54h-5v5H22v-5h-5V24h5z" vectorEffect="non-scaling-stroke" opacity="0.45" />
        <path d="M50 14L58.5 10.9" vectorEffect="non-scaling-stroke" /><path d="M50 14L56.4 7.6" vectorEffect="non-scaling-stroke" /><path d="M50 14L53.1 5.5" vectorEffect="non-scaling-stroke" /><path d="M50 14L49.2 5.0" vectorEffect="non-scaling-stroke" /><path d="M50 14L45.5 6.2" vectorEffect="non-scaling-stroke" /><path d="M50 14L42.6 8.8" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  )
}
