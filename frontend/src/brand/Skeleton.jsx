import './Skeleton.css'

// Shapes of what's coming instead of a white "Memuat…": a shimmer that runs
// 1.4s, linear, then the content crossfades in. Still under reduced motion.
export function Bone({ w = '100%', h = 14, r = 8, style }) {
  return <i className="sk-bone" style={{ width: w, height: h, borderRadius: r, ...style }} aria-hidden="true" />
}

// A page's skeleton: a bar on top, then cards of lines.
export function PageSkeleton({ label = 'Memuat', dark = true, cards = 2, cols = 1 }) {
  return (
    <div className="sk-page" role="status" aria-live="polite" aria-label={label}>
      <div className={`sk-bar${dark ? ' dark' : ''}`}><Bone w={120} h={18} /><Bone w={90} h={32} r={16} style={{ marginLeft: 'auto' }} /></div>
      <div className="sk-body" style={{ '--sk-cols': cols }}>
        <div className="sk-row"><Bone w={110} h={34} r={17} /><Bone w={90} h={34} r={17} /><Bone w={100} h={34} r={17} /></div>
        {Array.from({ length: cards }, (_, i) => (
          <div className="sk-card" key={i}>
            <Bone w="42%" h={24} />
            <Bone w="88%" /><Bone w="76%" /><Bone w="64%" />
          </div>
        ))}
      </div>
    </div>
  )
}

// A block inside a page (a tab's list).
export function BlockSkeleton({ rows = 4, label = 'Memuat' }) {
  return (
    <div className="sk-card" role="status" aria-live="polite" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => <Bone key={i} w={`${90 - i * 9}%`} />)}
    </div>
  )
}
