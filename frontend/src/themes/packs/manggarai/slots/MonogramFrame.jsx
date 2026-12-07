// Manggarai monogram frame: the round songke frame drawn as a fine circle with a fainter one outside it, small woven
// diamonds set round it, and songke's eight-armed star at the foot, in code (songke red via currentColor). The initials
// are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
        <ellipse cx="50" cy="50" rx="44" ry="46" strokeWidth="0.8" opacity="0.35" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="40.5" ry="42.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none" opacity="0.5"><path d="M50.00 4.40l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M64.36 7.05l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M77.00 14.69l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M86.37 26.40l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M91.36 40.76l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M91.36 56.04l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M86.37 70.40l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M77.00 82.11l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M23.00 82.11l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M13.63 70.40l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M8.64 56.04l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M8.64 40.76l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M13.63 26.40l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M23.00 14.69l1.6 1.6-1.6 1.6-1.6-1.6z" /><path d="M35.64 7.05l1.6 1.6-1.6 1.6-1.6-1.6z" /></g>
        <circle cx="50" cy="90" r="8" fill="var(--dg-bg, #e9e6d2)" stroke="none" />
        <path d="M50 90L56.50 90.00M50 90L54.60 94.60M50 90L50.00 96.50M50 90L45.40 94.60M50 90L43.50 90.00M50 90L45.40 85.40M50 90L50.00 83.50M50 90L54.60 85.40" strokeWidth="0.8" /><g fill="currentColor" stroke="none"><circle cx="56.50" cy="90.00" r="0.72" /><circle cx="54.60" cy="94.60" r="0.72" /><circle cx="50.00" cy="96.50" r="0.72" /><circle cx="45.40" cy="94.60" r="0.72" /><circle cx="43.50" cy="90.00" r="0.72" /><circle cx="45.40" cy="85.40" r="0.72" /><circle cx="50.00" cy="83.50" r="0.72" /><circle cx="54.60" cy="85.40" r="0.72" /><circle cx="50" cy="90" r="1.28" /></g>
      </svg>
    </span>
  )
}
