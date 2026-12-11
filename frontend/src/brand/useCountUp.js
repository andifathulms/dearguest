import { useEffect, useRef, useState } from 'react'

// A number that counts up once, the first time it shows (600ms, ease-out);
// later changes show at once. Reduced motion shows the number straight away.
export default function useCountUp(value, ms = 600) {
  const target = Number(value) || 0
  const done = useRef(false)
  const [n, setN] = useState(() => (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? target : 0))
  useEffect(() => {
    if (done.current || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || target === 0) { setN(target); done.current = true; return undefined }
    let raf
    const t0 = performance.now()
    const tick = now => {
      const p = Math.min(1, (now - t0) / ms)
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
      else done.current = true
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return n
}

export function CountUp({ value, ms }) {
  return useCountUp(value, ms)
}
