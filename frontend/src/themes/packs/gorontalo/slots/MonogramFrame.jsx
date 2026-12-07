// Gorontalo monogram frame: the photo ring's purple silk drawn as two fine ovals, with small karawo diamonds set round
// it and a karawo window (open mesh with a worked flower) at the foot, in code (royal purple via currentColor). The
// initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
        <ellipse cx="50" cy="50" rx="44" ry="46" strokeWidth="0.9" opacity="0.4" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="40" ry="42" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <g fill="currentColor" stroke="none" opacity="0.45"><path d="M71.00 9.69l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M86.37 25.80l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M92.00 47.80l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M86.37 69.80l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M71.00 85.91l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M29.00 85.91l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M13.63 69.80l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M8.00 47.80l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M13.63 25.80l2.2 2.2-2.2 2.2-2.2-2.2z" /><path d="M29.00 9.69l2.2 2.2-2.2 2.2-2.2-2.2z" /></g>
        <g fill="var(--dg-bg, #efebe8)" stroke="none"><path d="M50 81L59 90L50 99L41 90z" /></g>
        <path d="M50 82L58 90L50 98L42 90z" strokeWidth="0.7" /><path d="M43.00 91.00L51.00 83.00M43.00 89.00L51.00 97.00M44.00 92.00L52.00 84.00M44.00 88.00L52.00 96.00M45.00 93.00L53.00 85.00M45.00 87.00L53.00 95.00M46.00 94.00L54.00 86.00M46.00 86.00L54.00 94.00M47.00 95.00L55.00 87.00M47.00 85.00L55.00 93.00M48.00 96.00L56.00 88.00M48.00 84.00L56.00 92.00M49.00 97.00L57.00 89.00M49.00 83.00L57.00 91.00" strokeWidth="0.3" opacity="0.55" /><g fill="currentColor" stroke="none"><ellipse cx="52.16" cy="90.00" rx="1.60" ry="0.96" transform="rotate(0 52.16 90.00)" /><ellipse cx="50.00" cy="92.16" rx="1.60" ry="0.96" transform="rotate(90 50.00 92.16)" /><ellipse cx="47.84" cy="90.00" rx="1.60" ry="0.96" transform="rotate(180 47.84 90.00)" /><ellipse cx="50.00" cy="87.84" rx="1.60" ry="0.96" transform="rotate(270 50.00 87.84)" /><circle cx="50" cy="90" r="0.80" /></g>
      </svg>
    </span>
  )
}
