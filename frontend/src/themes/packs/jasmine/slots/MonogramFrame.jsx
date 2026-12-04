// Jasmine monogram frame: a ring of jasmine buds strung on a thread, like a small ronce, with
// a finer inner thread, drawn in code (gold via currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1">
        <ellipse cx="50" cy="50" rx="40" ry="42" vectorEffect="non-scaling-stroke" opacity="0.7" />
        <ellipse cx="50" cy="50" rx="34" ry="36" vectorEffect="non-scaling-stroke" opacity="0.35" strokeDasharray="1 3" />
        <g fill="currentColor" stroke="none">
          <ellipse cx="90.0" cy="50.0" rx="1.6" ry="3" transform="rotate(90 90.0 50.0)" />
          <ellipse cx="87.6" cy="64.4" rx="1.6" ry="3" transform="rotate(110 87.6 64.4)" />
          <ellipse cx="80.6" cy="77.0" rx="1.6" ry="3" transform="rotate(130 80.6 77.0)" />
          <ellipse cx="70.0" cy="86.4" rx="1.6" ry="3" transform="rotate(150 70.0 86.4)" />
          <ellipse cx="56.9" cy="91.4" rx="1.6" ry="3" transform="rotate(170 56.9 91.4)" />
          <ellipse cx="43.1" cy="91.4" rx="1.6" ry="3" transform="rotate(190 43.1 91.4)" />
          <ellipse cx="30.0" cy="86.4" rx="1.6" ry="3" transform="rotate(210 30.0 86.4)" />
          <ellipse cx="19.4" cy="77.0" rx="1.6" ry="3" transform="rotate(230 19.4 77.0)" />
          <ellipse cx="12.4" cy="64.4" rx="1.6" ry="3" transform="rotate(250 12.4 64.4)" />
          <ellipse cx="10.0" cy="50.0" rx="1.6" ry="3" transform="rotate(270 10.0 50.0)" />
          <ellipse cx="12.4" cy="35.6" rx="1.6" ry="3" transform="rotate(290 12.4 35.6)" />
          <ellipse cx="19.4" cy="23.0" rx="1.6" ry="3" transform="rotate(310 19.4 23.0)" />
          <ellipse cx="30.0" cy="13.6" rx="1.6" ry="3" transform="rotate(330 30.0 13.6)" />
          <ellipse cx="43.1" cy="8.6" rx="1.6" ry="3" transform="rotate(350 43.1 8.6)" />
          <ellipse cx="56.9" cy="8.6" rx="1.6" ry="3" transform="rotate(370 56.9 8.6)" />
          <ellipse cx="70.0" cy="13.6" rx="1.6" ry="3" transform="rotate(390 70.0 13.6)" />
          <ellipse cx="80.6" cy="23.0" rx="1.6" ry="3" transform="rotate(410 80.6 23.0)" />
          <ellipse cx="87.6" cy="35.6" rx="1.6" ry="3" transform="rotate(430 87.6 35.6)" />
        </g>
      </svg>
    </span>
  )
}
