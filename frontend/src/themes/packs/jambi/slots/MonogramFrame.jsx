// Jambi monogram frame: the photo frame's indigo oval, drawn in code as a double line with a row of small dots
// between, like a batik border's isen, a tampuk manggis rosette at the top and a pair of bungo pauh drops either side
// of a smaller rosette at the foot (madder via currentColor). The angso duo never appears on a small piece. The
// initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="currentColor" stroke="none">
        <ellipse cx="50" cy="50" rx="40" ry="42.5" fill="none" stroke="currentColor" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="33" ry="35.5" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.7" vectorEffect="non-scaling-stroke" />
        <g opacity="0.55"><circle cx="86.50" cy="50.00" r="0.75" /><circle cx="85.95" cy="56.77" r="0.75" /><circle cx="84.30" cy="63.34" r="0.75" /><circle cx="81.61" cy="69.50" r="0.75" /><circle cx="77.96" cy="75.07" r="0.75" /><circle cx="73.46" cy="79.88" r="0.75" /><circle cx="68.25" cy="83.77" r="0.75" /><circle cx="31.75" cy="83.77" r="0.75" /><circle cx="26.54" cy="79.88" r="0.75" /><circle cx="22.04" cy="75.07" r="0.75" /><circle cx="18.39" cy="69.50" r="0.75" /><circle cx="15.70" cy="63.34" r="0.75" /><circle cx="14.05" cy="56.77" r="0.75" /><circle cx="13.50" cy="50.00" r="0.75" /><circle cx="14.05" cy="43.23" r="0.75" /><circle cx="15.70" cy="36.66" r="0.75" /><circle cx="18.39" cy="30.50" r="0.75" /><circle cx="22.04" cy="24.93" r="0.75" /><circle cx="26.54" cy="20.12" r="0.75" /><circle cx="31.75" cy="16.23" r="0.75" /><circle cx="37.52" cy="13.35" r="0.75" /><circle cx="43.66" cy="11.59" r="0.75" /><circle cx="50.00" cy="11.00" r="0.75" /><circle cx="56.34" cy="11.59" r="0.75" /><circle cx="62.48" cy="13.35" r="0.75" /><circle cx="68.25" cy="16.23" r="0.75" /><circle cx="73.46" cy="20.12" r="0.75" /><circle cx="77.96" cy="24.93" r="0.75" /><circle cx="81.61" cy="30.50" r="0.75" /><circle cx="84.30" cy="36.66" r="0.75" /><circle cx="85.95" cy="43.23" r="0.75" /></g>
        <path d="M52.34 3.47a2.34 2.34 0 1 0 -4.68 0a2.34 2.34 0 1 0 4.68 0zM56.17 6.25a2.34 2.34 0 1 0 -4.68 0a2.34 2.34 0 1 0 4.68 0zM54.71 10.76a2.34 2.34 0 1 0 -4.68 0a2.34 2.34 0 1 0 4.68 0zM49.97 10.76a2.34 2.34 0 1 0 -4.68 0a2.34 2.34 0 1 0 4.68 0zM48.51 6.25a2.34 2.34 0 1 0 -4.68 0a2.34 2.34 0 1 0 4.68 0z" opacity="0.9" />
        <path d="M51.44 89.52a1.44 1.44 0 1 0 -2.88 0a1.44 1.44 0 1 0 2.88 0zM53.80 91.23a1.44 1.44 0 1 0 -2.88 0a1.44 1.44 0 1 0 2.88 0zM52.90 94.01a1.44 1.44 0 1 0 -2.88 0a1.44 1.44 0 1 0 2.88 0zM49.98 94.01a1.44 1.44 0 1 0 -2.88 0a1.44 1.44 0 1 0 2.88 0zM49.08 91.23a1.44 1.44 0 1 0 -2.88 0a1.44 1.44 0 1 0 2.88 0zM44.00 92.00C44.00 88.00 36.00 89.20 36.00 92.00Q34.80 93.20 36.00 93.60C39.20 94.40 44.00 95.20 44.00 92.00zM56.00 92.00C56.00 96.00 64.00 94.80 64.00 92.00Q65.20 90.80 64.00 90.40C60.80 89.60 56.00 88.80 56.00 92.00z" opacity="0.8" />
      </svg>
    </span>
  )
}
