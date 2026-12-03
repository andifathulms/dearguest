// Lighthouse CI on the prod-like stack (production build, nginx gzip, TLS),
// Lighthouse's mobile profile: slow 4G (150 ms RTT, 1.6 Mbps) and a 4x CPU
// slowdown, as in the Phase 1 budget (THEMEPACK-REPORT.md §4). Budgets are
// the values measured in Phase 5 plus a margin (LAUNCH-READINESS.md); CI
// fails when a page gets slower or heavier than that.
const BASE = process.env.LH_BASE || 'https://localhost:8443'
const page = (path, budgets) => ({ url: `${BASE}${path}`, budgets })

// Measured December 2026 on this config (median of 3) -> budget (+~15 %).
// Phase 5's byte budgets (invitation 680 KB, /tema 1280 KB) predate the
// section art, scenes, depth layers and preview videos, and went unenforced
// while this job couldn't start; the time budgets are tighter than Phase 5's.
//   invitation  LCP 3.30 s -> 3.9 s,   956 KB -> 1100 KB (art behind the cover)
//   landing     LCP 3.12 s -> 3.6 s,   964 KB -> 1110 KB
//   /tema       LCP 2.25 s -> 2.6 s,  3159 KB -> 3630 KB (two preview videos
//               that start after load, ~1.6 MB of it)
const budget = (lcp, bytes) => ({
  'largest-contentful-paint': ['error', { maxNumericValue: lcp, aggregationMethod: 'median-run' }],
  'cumulative-layout-shift': ['error', { maxNumericValue: 0.1, aggregationMethod: 'median-run' }],
  'total-blocking-time': ['error', { maxNumericValue: 300, aggregationMethod: 'median-run' }],
  'total-byte-weight': ['error', { maxNumericValue: bytes * 1024, aggregationMethod: 'median-run' }],
})
const invitation = budget(3900, 1100)
const pages = [
  page('/', budget(3600, 1110)),
  page('/tema', budget(2600, 3630)),
  page('/demo-taman-sage', invitation),
  page('/demo-taman-sage/LHC2PQ', invitation),
]

module.exports = {
  ci: {
    collect: {
      url: pages.map(p => p.url),
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--ignore-certificate-errors --no-sandbox',
        // The mobile defaults: simulated slow 4G + 4x CPU, 412x823 phone.
        throttlingMethod: 'simulate',
        onlyCategories: ['performance'],
      },
    },
    assert: {
      assertMatrix: pages.map(p => ({ matchingUrlPattern: `^${p.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, assertions: p.budgets })),
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' },
  },
}
