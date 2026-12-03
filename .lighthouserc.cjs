// Lighthouse CI on the prod-like stack (production build, nginx gzip, TLS),
// Lighthouse's mobile profile: slow 4G (150 ms RTT, 1.6 Mbps) and a 4x CPU
// slowdown, as in the Phase 1 budget (THEMEPACK-REPORT.md §4). Budgets are
// the values measured in Phase 5 plus a margin (LAUNCH-READINESS.md); CI
// fails when a page gets slower or heavier than that.
const BASE = process.env.LH_BASE || 'https://localhost:8443'
const page = (path, budgets) => ({ url: `${BASE}${path}`, budgets })

// Budgets: CI's own measurements (this config, median of 3; December 2026) + ~10 %.
// Byte weight depends on the machine: CI's Chrome fetches more of the lazy images
// below the fold than a laptop does, so budgets are set from CI, never locally.
//   invitation  LCP 3.30 s -> 3.9 s,  1131 KB -> 1250 KB (lazy section art fetched early)
//   landing     LCP 2.93 s -> 3.6 s,   947 KB -> 1040 KB (after the 540 px previews)
//   /tema       LCP 2.14 s -> 2.6 s,  2993 KB -> 3300 KB (two preview videos after load)
const budget = (lcp, bytes) => ({
  'largest-contentful-paint': ['error', { maxNumericValue: lcp, aggregationMethod: 'median-run' }],
  'cumulative-layout-shift': ['error', { maxNumericValue: 0.1, aggregationMethod: 'median-run' }],
  'total-blocking-time': ['error', { maxNumericValue: 300, aggregationMethod: 'median-run' }],
  'total-byte-weight': ['error', { maxNumericValue: bytes * 1024, aggregationMethod: 'median-run' }],
})
const invitation = budget(3900, 1250)
const pages = [
  page('/', budget(3600, 1040)),
  page('/tema', budget(2600, 3300)),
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
