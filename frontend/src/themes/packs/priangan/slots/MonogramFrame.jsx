// Priangan monogram frame: a fine ring with short slanting strokes round it like the lereng's diagonal bands, and a
// jasmine flower at the foot, in code (dusty rose via currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="50" cy="50" rx="40.5" ry="42.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g strokeWidth="0.7" opacity="0.5"><path d="M50.00 4.80L53.22 1.92" /><path d="M56.76 5.36L60.39 3.04" /><path d="M63.35 7.01L67.31 5.31" /><path d="M69.61 9.73L73.79 8.68" /><path d="M75.39 13.43L79.70 13.08" /><path d="M80.55 18.04L84.87 18.38" /><path d="M84.95 23.43L89.18 24.46" /><path d="M88.49 29.48L92.53 31.17" /><path d="M91.09 36.03L94.83 38.34" /><path d="M92.67 42.93L96.02 45.80" /><path d="M93.20 50.00L96.09 53.36" /><path d="M92.67 57.07L95.02 60.84" /><path d="M91.09 63.97L92.84 68.06" /><path d="M88.49 70.52L89.60 74.82" /><path d="M84.95 76.57L85.39 80.98" /><path d="M80.55 81.96L80.31 86.38" /><path d="M75.39 86.57L74.48 90.88" /><path d="M69.61 90.27L68.05 94.37" /><path d="M30.39 90.27L26.21 91.32" /><path d="M24.61 86.57L20.30 86.92" /><path d="M19.45 81.96L15.13 81.62" /><path d="M15.05 76.57L10.82 75.54" /><path d="M11.51 70.52L7.47 68.83" /><path d="M8.91 63.97L5.17 61.66" /><path d="M7.33 57.07L3.98 54.20" /><path d="M6.80 50.00L3.91 46.64" /><path d="M7.33 42.93L4.98 39.16" /><path d="M8.91 36.03L7.16 31.94" /><path d="M11.51 29.48L10.40 25.18" /><path d="M15.05 23.43L14.61 19.02" /><path d="M19.45 18.04L19.69 13.62" /><path d="M24.61 13.43L25.52 9.12" /><path d="M30.39 9.73L31.95 5.63" /><path d="M36.65 7.01L38.82 3.23" /><path d="M43.24 5.36L45.97 1.98" /></g>
        <circle cx="50" cy="91" r="8" fill="var(--dg-bg, #f0e9d5)" stroke="none" />
        <path d="M50.00 91.00Q46.85 85.54 50.00 85.00Q53.15 85.54 50.00 91.00M50.00 91.00Q54.22 86.32 55.71 89.15Q56.16 92.31 50.00 91.00M50.00 91.00Q55.76 93.56 53.53 95.85Q50.66 97.27 50.00 91.00M50.00 91.00Q49.34 97.27 46.47 95.85Q44.24 93.56 50.00 91.00M50.00 91.00Q43.84 92.31 44.29 89.15Q45.78 86.32 50.00 91.00" strokeWidth="0.8" />
        <circle cx="50" cy="91" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    </span>
  )
}
