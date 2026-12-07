// Sirih monogram frame: an oval edged with the batik's tumpal (small triangles pointing in), a betel leaf at the
// top and a jasmine flower at the foot, in code (Betawi red via currentColor). The initials are live text.
export default function MonogramFrame({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="50" cy="50" rx="39.5" ry="41.5" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <ellipse cx="50" cy="50" rx="44.5" ry="46.5" strokeWidth="0.5" opacity="0.5" />
        <g strokeWidth="0.6" opacity="0.55"><path d="M94.43 47.44L89.50 50.00L94.43 52.56" /><path d="M94.33 54.08L89.10 55.91L93.63 59.14" /><path d="M93.32 60.63L87.90 61.69L91.94 65.53" /><path d="M91.43 66.96L85.93 67.24L89.40 71.61" /><path d="M88.70 72.95L83.23 72.44L86.06 77.25" /><path d="M85.18 78.47L79.85 77.18L81.98 82.34" /><path d="M80.95 83.42L75.87 81.36L77.25 86.76" /><path d="M76.08 87.68L71.36 84.91L71.96 90.44" /><path d="M70.68 91.17L66.41 87.75L66.23 93.30" /><path d="M33.77 93.30L33.59 87.75L29.32 91.17" /><path d="M28.04 90.44L28.64 84.91L23.92 87.68" /><path d="M22.75 86.76L24.13 81.36L19.05 83.42" /><path d="M18.02 82.34L20.15 77.18L14.82 78.47" /><path d="M13.94 77.25L16.77 72.44L11.30 72.95" /><path d="M10.60 71.61L14.07 67.24L8.57 66.96" /><path d="M8.06 65.53L12.10 61.69L6.68 60.63" /><path d="M6.37 59.14L10.90 55.91L5.67 54.08" /><path d="M5.57 52.56L10.50 50.00L5.57 47.44" /><path d="M5.67 45.92L10.90 44.09L6.37 40.86" /><path d="M6.68 39.37L12.10 38.31L8.06 34.47" /><path d="M8.57 33.04L14.07 32.76L10.60 28.39" /><path d="M11.30 27.05L16.77 27.56L13.94 22.75" /><path d="M14.82 21.53L20.15 22.82L18.02 17.66" /><path d="M19.05 16.58L24.13 18.64L22.75 13.24" /><path d="M23.92 12.32L28.64 15.09L28.04 9.56" /><path d="M29.32 8.83L33.59 12.25L33.77 6.70" /><path d="M66.23 6.70L66.41 12.25L70.68 8.83" /><path d="M71.96 9.56L71.36 15.09L76.08 12.32" /><path d="M77.25 13.24L75.87 18.64L80.95 16.58" /><path d="M81.98 17.66L79.85 22.82L85.18 21.53" /><path d="M86.06 22.75L83.23 27.56L88.70 27.05" /><path d="M89.40 28.39L85.93 32.76L91.43 33.04" /><path d="M91.94 34.47L87.90 38.31L93.32 39.37" /><path d="M93.63 40.86L89.10 44.09L94.33 45.92" /></g>
        <circle cx="50" cy="4" r="6" fill="var(--dg-bg, #f5efe0)" stroke="none" />
        <path d="M50 9.4C46.8 7.4 44.6 5.2 45.1 2.8C45.6 0.8 48 0.5 50 2C52 0.5 54.4 0.8 54.9 2.8C55.4 5.2 53.2 7.4 50 9.4ZM50 2V8.6" strokeWidth="0.8" />
        <circle cx="50" cy="96" r="7" fill="var(--dg-bg, #f5efe0)" stroke="none" />
        <path d="M50.00 96.00Q48.17 92.22 50.00 90.40Q51.83 92.22 50.00 96.00M50.00 96.00Q53.03 93.09 55.33 94.27Q54.16 96.57 50.00 96.00M50.00 96.00Q53.70 97.99 53.29 100.53Q50.74 100.13 50.00 96.00M50.00 96.00Q49.26 100.13 46.71 100.53Q46.30 97.99 50.00 96.00M50.00 96.00Q45.84 96.57 44.67 94.27Q46.97 93.09 50.00 96.00" strokeWidth="0.8" />
        <circle cx="50" cy="96" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    </span>
  )
}
