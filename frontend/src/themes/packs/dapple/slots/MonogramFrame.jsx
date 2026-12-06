// Dapple monogram frame: the limewash oval of the photo frame, drawn as a fine line with a softer one beside it like
// its shadow on the wall, and a kersen sprig with one small white flower at the foot, in code (honey via
// currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
        <ellipse cx="51.5" cy="51.5" rx="42" ry="44" strokeWidth="1.6" opacity="0.18" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="41" ry="43" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none">
          <g opacity="0.5"><path d="M46.00 91.00Q42.72 87.68 38.25 89.02Q41.53 92.34 46.00 91.00z" /><path d="M54.00 91.00Q58.47 92.34 61.75 89.02Q57.28 87.68 54.00 91.00z" /><path d="M42.00 93.50Q38.57 92.57 36.27 95.27Q39.70 96.20 42.00 93.50z" /><path d="M58.00 93.50Q60.30 96.20 63.73 95.27Q61.43 92.57 58.00 93.50z" /></g>
          <g opacity="0.45"><circle cx="50.00" cy="87.40" r="1.8" /><circle cx="52.47" cy="89.20" r="1.8" /><circle cx="51.53" cy="92.10" r="1.8" /><circle cx="48.47" cy="92.10" r="1.8" /><circle cx="47.53" cy="89.20" r="1.8" /></g>
          <circle cx="50" cy="90" r="1.1" />
        </g>
      </svg>
    </span>
  )
}
