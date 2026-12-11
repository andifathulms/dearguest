import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import api from '../api/client.js'
import { guestPath, invitationPath, takeEarly } from '../utils/earlyInvitation.js'
import ThemeRenderer from '../themes/ThemeRenderer.jsx'
import { GuestProvider } from '../copy/GuestContext.jsx'
import { catalogThemes } from '../themes/registry.js'
import { listenToEditor, listenForNames, scrollPreviewTo } from '../utils/previewChannel.js'

// "Pakai tema ini" bar for theme demos opened from /tema/:id (see DemoBar).
const DemoBar = lazy(() => import('../components/ui/DemoBar.jsx'))
// Mode Penerima Tamu: the guest's QR, only on personal links around the wedding days.
const CheckinQr = lazy(() => import('../components/ui/CheckinQr.jsx'))

export default function InvitationPage() {
  const { slug, code: pathCode } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  // Personal links: /<slug>/<code>, or the legacy ?to=&g=<code>.
  const legacyCode = searchParams.get('g') || ''
  const code = pathCode || legacyCode
  // Owner draft preview: fetch via the authenticated editor endpoint.
  const preview = searchParams.get('preview') === '1'

  const [invitation, setInvitation] = useState(null)
  const [guest, setGuest] = useState(null)
  const [status, setStatus] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  // In the editor's live preview, the editor sends the draft as the couple
  // types; once one has arrived, the page's own (older) fetch must not win.
  const gotDraft = useRef(false)
  useEffect(() => {
    if (!preview) return
    return listenToEditor({
      onDraft: draft => { gotDraft.current = true; setInvitation(draft); setStatus('ok') },
      // "Sampul" shows the cover (with a guest's name, if one was typed); any other part hides it.
      onFocus: section => { setPreviewCover(section === 'sampul'); scrollPreviewTo(section) },
      onGuest: name => setTryNames(cur => ({ ...(cur || {}), guest: name })),
    })
  }, [preview])

  // On a demo framed by the theme page, the visitor's own names try the theme on.
  // Never on a couple's invitation: only the catalogue's demo slugs listen.
  const [tryNames, setTryNames] = useState(null)
  const [previewCover, setPreviewCover] = useState(false)
  const isDemo = useMemo(() => catalogThemes().some(t => t.demo === slug), [slug])
  useEffect(() => (isDemo && !preview ? listenForNames(setTryNames) : undefined), [isDemo, preview])

  // A legacy ?g= link becomes the clean /<slug>/<code> (same page, no reload).
  useEffect(() => {
    if (!pathCode && legacyCode) navigate(`/${slug}/${encodeURIComponent(legacyCode)}`, { replace: true })
  }, [slug, pathCode, legacyCode, navigate])

  // Invitations are private pages: keep them out of search results (nginx also
  // sends X-Robots-Tag; this covers crawlers that render the app).
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  // The guest's name comes from the couple's list, never from the URL.
  useEffect(() => {
    if (!code) { setGuest(null); return }
    // main.jsx may already have asked (utils/earlyInvitation.js).
    const path = guestPath(slug, code)
    takeEarly(path, () => api.get(path))
      .then(({ data }) => {
        setGuest({ code: data.code, name: data.name, maxPax: data.max_pax })
        // Tell the couple this guest opened their link (no IP or device is
        // stored; the server ignores crawlers, the couple and quick repeats).
        if (!preview) api.post(`/invitations/${slug}/guest/${encodeURIComponent(data.code)}/open/`).catch(() => {})
      })
      .catch(() => setGuest(null))   // unknown code: a general invitation
  }, [slug, code, preview])

  // ?variant= (theme page's toggle) is honoured by the server for demo invitations only.
  const variant = searchParams.get('variant') || ''
  // A personal link's code picks the events for the guest's group (sessions).
  useEffect(() => {
    const path = invitationPath(slug, { variant, code })
    const request = preview ? api.get(`/my/invitations/${slug}/`) : takeEarly(path, () => api.get(path))
    request
      .then(res => {
        if (gotDraft.current) return
        setInvitation(res.data)
        setStatus('ok')
      })
      .catch(err => {
        const code = err.response?.status
        const detail = err.response?.data?.detail || ''
        if (code === 404) {
          setErrorMessage('Undangan tidak ditemukan.')
        } else if (code === 403) {
          setErrorMessage(detail || 'Undangan belum aktif.')
        } else {
          setErrorMessage('Terjadi kesalahan. Silakan coba lagi.')
        }
        setStatus('error')
      })
  }, [slug, preview, variant, code])

  if (status === 'loading') {
    return (
      <div className="inv-status">
        <div className="inv-loader" aria-hidden="true">
          <span /><span /><span />
        </div>
        <p className="inv-status-text">Membuka undangan…</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="inv-status">
        <div className="inv-status-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
          </svg>
        </div>
        <p className="inv-status-title">{errorMessage}</p>
        <a className="inv-status-link" href="/">Kembali ke beranda</a>
      </div>
    )
  }

  // A ?to= name still shows on the cover of a general link (never on previews).
  const guestName = tryNames?.guest?.trim() || guest?.name || (pathCode ? '' : searchParams.get('to') || '')
  // Only on a demo opened from the theme page, never inside its phone frame.
  const demoTheme = searchParams.get('from') === 'tema' && window.self === window.top
    ? catalogThemes().find(t => t.demo === slug) : null
  const shown = tryNames && (tryNames.bride || tryNames.groom) && invitation.couple
    ? { ...invitation, couple: { ...invitation.couple, bride_name: tryNames.bride || invitation.couple.bride_name, groom_name: tryNames.groom || invitation.couple.groom_name } }
    : invitation
  return (
    <GuestProvider value={guest}>
      {/* In the editor's live preview, a new photo filter re-renders the page:
          WebKit doesn't always restyle the photos for the attribute alone. */}
      <ThemeRenderer key={preview ? invitation.photo_filter || 'none' : undefined} invitation={shown} guestName={guestName} preview={preview} previewCover={preview && previewCover} />
      {demoTheme && <Suspense fallback={null}><DemoBar theme={demoTheme} /></Suspense>}
      {invitation.checkin_qr && guest && <Suspense fallback={null}><CheckinQr slug={slug} guest={guest} seat={invitation.seat} /></Suspense>}
    </GuestProvider>
  )
}
