// Mandailing monogram frame: a fine ring with a fainter one outside it, the cloth's small gold-thread triangles set
// round it, and at the foot its lozenge with a short knotted fringe, in code (maroon via currentColor). The initials
// are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="50" cy="50" rx="44" ry="46" strokeWidth="0.8" opacity="0.35" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="40.5" ry="42.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none" opacity="0.5"><path d="M50.00 2.30l1.2 2.2h-2.4z" /><path d="M63.75 4.58l1.2 2.2h-2.4z" /><path d="M76.16 11.18l1.2 2.2h-2.4z" /><path d="M86.00 21.47l1.2 2.2h-2.4z" /><path d="M92.32 34.43l1.2 2.2h-2.4z" /><path d="M94.50 48.80l1.2 2.2h-2.4z" /><path d="M92.32 63.17l1.2 2.2h-2.4z" /><path d="M86.00 76.13l1.2 2.2h-2.4z" /><path d="M76.16 86.42l1.2 2.2h-2.4z" /><path d="M23.84 86.42l1.2 2.2h-2.4z" /><path d="M14.00 76.13l1.2 2.2h-2.4z" /><path d="M7.68 63.17l1.2 2.2h-2.4z" /><path d="M5.50 48.80l1.2 2.2h-2.4z" /><path d="M7.68 34.43l1.2 2.2h-2.4z" /><path d="M14.00 21.47l1.2 2.2h-2.4z" /><path d="M23.84 11.18l1.2 2.2h-2.4z" /><path d="M36.25 4.58l1.2 2.2h-2.4z" /></g>
        <circle cx="50" cy="90" r="8" fill="var(--dg-bg, #fae9be)" stroke="none" />
        <path d="M50 83.5l6.5 6.5-6.5 6.5-6.5-6.5z" strokeWidth="0.9" />
        <path d="M50 87l3 3-3 3-3-3z" strokeWidth="0.6" opacity="0.6" />
        <g strokeWidth="0.6" opacity="0.7"><path d="M44 96.5v3" /><path d="M46 96.5v3" /><path d="M48 96.5v3" /><path d="M50 96.5v3" /><path d="M52 96.5v3" /><path d="M54 96.5v3" /><path d="M56 96.5v3" /></g>
        <circle cx="50" cy="90" r="1" fill="currentColor" stroke="none" />
      </svg>
    </span>
  )
}
