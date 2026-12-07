// Agam monogram frame: a ring of fine silver wire with a fainter one outside it, granules set round it like Koto Gadang
// filigree, and a five-looped filigree flower at the foot, in code (emerald via currentColor). The initials are live
// text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="50" cy="50" rx="43" ry="45" strokeWidth="0.7" opacity="0.4" strokeDasharray="0.1 2.2" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="40.5" ry="42.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none" opacity="0.55"><circle cx="50.00" cy="2.50" r="0.62" /><circle cx="61.78" cy="4.12" r="0.62" /><circle cx="72.75" cy="8.86" r="0.62" /><circle cx="82.17" cy="16.41" r="0.62" /><circle cx="89.40" cy="26.25" r="0.62" /><circle cx="93.95" cy="37.71" r="0.62" /><circle cx="95.50" cy="50.00" r="0.62" /><circle cx="93.95" cy="62.29" r="0.62" /><circle cx="89.40" cy="73.75" r="0.62" /><circle cx="82.17" cy="83.59" r="0.62" /><circle cx="72.75" cy="91.14" r="0.62" /><circle cx="27.25" cy="91.14" r="0.62" /><circle cx="17.83" cy="83.59" r="0.62" /><circle cx="10.60" cy="73.75" r="0.62" /><circle cx="6.05" cy="62.29" r="0.62" /><circle cx="4.50" cy="50.00" r="0.62" /><circle cx="6.05" cy="37.71" r="0.62" /><circle cx="10.60" cy="26.25" r="0.62" /><circle cx="17.83" cy="16.41" r="0.62" /><circle cx="27.25" cy="8.86" r="0.62" /><circle cx="38.22" cy="4.12" r="0.62" /></g>
        <circle cx="50" cy="91" r="8" fill="var(--dg-bg, #f4eee2)" stroke="none" />
        <path d="M50.00 91.00C47.99 86.49 50.00 84.50 50.00 84.50S52.01 86.49 50.00 91.00M50.00 91.00C53.67 87.69 56.18 88.99 56.18 88.99S54.91 91.52 50.00 91.00M50.00 91.00C54.28 93.47 53.82 96.26 53.82 96.26S51.02 95.83 50.00 91.00M50.00 91.00C48.98 95.83 46.18 96.26 46.18 96.26S45.72 93.47 50.00 91.00M50.00 91.00C45.09 91.52 43.82 88.99 43.82 88.99S46.33 87.69 50.00 91.00" strokeWidth="0.7" />
        <circle cx="50" cy="91" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    </span>
  )
}
