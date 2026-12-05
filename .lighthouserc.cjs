// Lighthouse CI on the prod-like stack (production build, nginx gzip, TLS),
// Lighthouse's mobile profile: slow 4G (150 ms RTT, 1.6 Mbps) and a 4x CPU
// slowdown, as in the Phase 1 budget (THEMEPACK-REPORT.md §4). Budgets are
// the values measured in Phase 5 plus a margin (LAUNCH-READINESS.md); CI
// fails when a page gets slower or heavier than that.
const BASE = process.env.LH_BASE || 'https://localhost:8443'
const page = (path, budgets) => ({ url: `${BASE}${path}`, budgets })

// Budgets: CI's own measurements (this config, median of 3) + ~10 %. Byte weight
// depends on the machine: CI's Chrome fetches more of the lazy images below the
// fold than a laptop does, so budgets are set from CI, never locally.
// Re-measured 5 December 2026 (run 47484081998): the site had grown since the
// first budgets (3 December).
//   landing     LCP 3.08 s -> 3.6 s,  1180 KB -> 1300 KB (the boutique sections'
//               real editor and product screenshots, more preview stills)
//   /tema       LCP 2.26 s -> 2.6 s,  3496 KB -> 3850 KB (29 themes, not 17; two
//               preview videos that start after load are ~1.6 MB of it)
//               6 December: ~4.07 MB with 32 themes. Since then a still loads only near the
//               screen and a phone's preview video only after the visitor scrolls or touches
//               (ThemePreview.jsx): ~0.3 MB of previews before any interaction, whatever the
//               number of themes. CI then measured 647 KB (runs 47542344410, 47547965435);
//               its simulated LCP rose from 2.26 s to 2.85 s, while the observed LCP fell
//               from 403 ms to 255 ms: Lantern now chains the first stills behind the script
//               that mounts them. Budget: 3.0 s and 720 KB (+10 %).
//   invitation  LCP 4.37 s -> 4.8 s,  1304 KB -> 1440 KB. The LCP moved from 3.3 s
//               when the opening veil began to play on every visit (the doors
//               over Taman Sage's cover, 3-4 December): the cover paints once the
//               doors part. Bring it back toward 3.9 s by making the first paint
//               under the veil count, then tighten this.
const budget = (lcp, bytes) => ({
  'largest-contentful-paint': ['error', { maxNumericValue: lcp, aggregationMethod: 'median-run' }],
  'cumulative-layout-shift': ['error', { maxNumericValue: 0.1, aggregationMethod: 'median-run' }],
  'total-blocking-time': ['error', { maxNumericValue: 300, aggregationMethod: 'median-run' }],
  'total-byte-weight': ['error', { maxNumericValue: bytes * 1024, aggregationMethod: 'median-run' }],
})
const invitation = budget(4800, 1440)
const pages = [
  page('/', budget(3600, 1300)),
  page('/tema', budget(3000, 720)),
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
