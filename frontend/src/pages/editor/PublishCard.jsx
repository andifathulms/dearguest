import { useState, useEffect, useCallback } from 'react'
import api from '../../api/client.js'
import { formatRp } from '../../brand/plans.js'
import { normaliseCode, voucherLabel } from '../../utils/vouchers.js'
import { copyText } from '../../utils/clipboard.js'
import { Icon } from '../../brand/icons.jsx'
import { goTo } from './progress.js'
import SealMoment, { alreadySealed } from '../../brand/SealMoment.jsx'
import CodeBoxes, { CODE_LEN } from '../../brand/CodeBoxes.jsx'
import LiveCover, { LIVE } from '../../brand/LiveCover.jsx'
import { getTheme } from '../../themes/registry.js'
import { orderedNames } from '../../utils/coupleOrder.js'

// Paying and going live: the last step of the editor, in three stages the couple
// can move between: Periksa (the six checks and the cover guests see first),
// Bayar (a receipt: plan, add-ons, voucher, where to pay, the WhatsApp hand-off)
// and Aktifkan (six code boxes; pasting the admin's message fills them).

const ADMIN_WA = import.meta.env.VITE_ADMIN_WHATSAPP_NUMBER || '6285111044573'

// One line at the top of the editor: where the invitation stands.
export function StatusStrip({ inv, checks }) {
  if (inv.is_active) {
    return (
      <div className="ed-strip live">
        <p><b>Undangan aktif.</b> Tamu sudah bisa membukanya.</p>
        <a className="ed-link" href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer">Lihat undangan{Icon.external}</a>
      </div>
    )
  }
  const left = checks.filter(c => !c.ok).length
  const paid = (inv.tier || 'free') !== 'free'
  return (
    <div className="ed-strip">
      <p>
        <b>{paid ? 'Lunas.' : 'Coba gratis.'}</b>{' '}
        {paid ? 'Masukkan kode aktivasi untuk membagikan undangan.'
          : left ? `Isi dan lihat pratinjau sepuasnya. ${left} bagian utama lagi sebelum siap dibagikan.`
            : 'Semua bagian utama sudah terisi. Undangan siap dipublikasikan.'}
      </p>
      <button type="button" className="ed-link ed-show-sm" onClick={() => goTo('sec-publikasi')}>Publikasikan{Icon.arrow}</button>
    </div>
  )
}

// A voucher code the couple pastes before paying: it holds their place in the
// voucher's quota and shows the prices after it (backend vouchers.py).
function VoucherBox({ slug, onChange }) {
  const [state, setState] = useState(null)   // { voucher, prices }
  const [code, setCode] = useState('')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    api.get(`/my/invitations/${slug}/voucher/`).then(({ data }) => { setState(data); onChange(data) }).catch(() => {})
  }, [slug, onChange])

  async function apply(e) {
    e.preventDefault()
    const clean = normaliseCode(code)
    if (!clean) return
    setBusy(true)
    setErr('')
    try {
      const { data } = await api.post(`/my/invitations/${slug}/voucher/`, { code: clean })
      setState(data); onChange(data); setCode(''); setOpen(false)
    } catch (ex) {
      setErr(ex.response?.status === 429 ? 'Terlalu banyak percobaan. Coba lagi sebentar lagi.'
        : ex.response?.data?.detail || 'Kode tidak bisa dipakai.')
    } finally { setBusy(false) }
  }
  async function remove() {
    setBusy(true)
    try { const { data } = await api.delete(`/my/invitations/${slug}/voucher/`); setState(data); onChange(data) }
    finally { setBusy(false) }
  }

  const v = state?.voucher
  if (v) {
    return (
      <div className="ed-voucher on">
        <span><b>Voucher {v.code}</b> · potongan {voucherLabel(v)}</span>
        <button type="button" className="ed-mini" onClick={remove} disabled={busy}>Lepas</button>
      </div>
    )
  }
  if (!open) return <button type="button" className="ed-voucher-toggle" onClick={() => setOpen(true)}>Punya kode voucher?</button>
  return (
    <form className="ed-voucher" onSubmit={apply}>
      <input className="ed-input ed-code" aria-label="Kode voucher" value={code} autoFocus placeholder="Kode voucher"
        onChange={e => setCode(e.target.value.toUpperCase())} />
      <button className="ed-btn ed-btn-sm" type="submit" disabled={busy}>{busy ? 'Memeriksa…' : 'Pakai'}</button>
      {err && <p className="ed-pub-err">{err}</p>}
    </form>
  )
}

// Plans, add-ons and where to pay, from the backoffice (Pembayaran).
function useShop() {
  const [shop, setShop] = useState({ plans: [], addons: [], methods: [] })
  useEffect(() => {
    api.get('/site/marketing/').then(({ data }) => setShop({
      plans: (data.plans || []).filter(p => p.price > 0),
      addons: data.addons || [],
      methods: data.payment_methods || [],
    })).catch(() => {})
  }, [])
  return shop
}

function AddonPicker({ addons, picked, onToggle, owned = [] }) {
  const open = addons.filter(a => !owned.includes(a.slug))
  if (!open.length) return null
  return (
    <fieldset className="ed-addons">
      <legend className="ed-label">Tambahan <span className="ed-opt">opsional</span></legend>
      {open.map(a => (
        <label key={a.slug} className={`ed-addon ${picked.includes(a.slug) ? 'on' : ''}`}>
          <input type="checkbox" checked={picked.includes(a.slug)} onChange={() => onToggle(a.slug)} />
          <span className="ed-addon-text"><b>{a.name}</b>{a.description && <small>{a.description}</small>}</span>
          <span className="ed-addon-price">+{formatRp(a.price)}</span>
        </label>
      ))}
    </fieldset>
  )
}

// The order as line items, so a ticked add-on shows up in the total at once.
function Receipt({ lines, total }) {
  return (
    <dl className="ed-receipt" aria-label="Ringkasan pembayaran">
      {lines.map(l => (
        <div key={l.label} className={l.minus ? 'minus' : ''}>
          <dt>{l.label}</dt>
          <dd>{l.minus ? `−${formatRp(l.amount)}` : formatRp(l.amount)}</dd>
        </div>
      ))}
      <div className="total"><dt>Total</dt><dd>{formatRp(total)}</dd></div>
    </dl>
  )
}

function PayMethods({ methods, notify }) {
  // Without payment methods set in the backoffice, the admin sends the account by WhatsApp.
  if (methods.length === 0) return <p className="ed-hint">Nomor rekening dikirim admin lewat WhatsApp.</p>
  return (
    <div className="ed-pay">
      <p className="ed-pay-total">Transfer ke salah satu:</p>
      {methods.map((m, i) => m.kind === 'qris' && m.qris_image ? (
        <figure key={i} className="ed-pay-qris">
          <a href={m.qris_image} target="_blank" rel="noopener noreferrer"><img src={m.qris_image} alt={`QRIS ${m.account_name || 'Vowvella'}`} /></a>
          <figcaption>{m.label}{m.account_name ? ` · a.n. ${m.account_name}` : ''}<br />Scan dari aplikasi bank atau e-wallet apa pun. Ketuk untuk memperbesar.</figcaption>
        </figure>
      ) : (
        <div key={i} className="ed-pay-acct">
          <span><b>{m.label}</b> <span className="ed-pay-num">{m.account_number}</span>{m.account_name ? <small> a.n. {m.account_name}</small> : null}</span>
          <button type="button" className="ed-mini" onClick={() => copyText(m.account_number).then(() => notify('Nomor disalin'), () => {})}>Salin</button>
        </div>
      ))}
    </div>
  )
}

// The WhatsApp hand-off: opens the chat with the payment message.
function WaButton({ href, onClick, children }) {
  return (
    <a className="ed-btn ed-btn-wa" href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>
      {Icon.whatsapp}{children}
    </a>
  )
}

const toggle = (list, slug) => (list.includes(slug) ? list.filter(s => s !== slug) : [...list, slug])
const namesOf = (addons, slugs) => slugs.map(s => addons.find(a => a.slug === s)?.name || s).join(', ')

export default function PublishCard({ inv, checks, reload, notify }) {
  const shop = useShop()
  // The seal moment, once, when this card activates the invitation.
  const [seal, setSeal] = useState(false)
  const moment = seal && <SealMoment inv={inv} onClose={() => setSeal(false)} />
  if (inv.is_active) return <>{moment}<AddonCard inv={inv} shop={shop} reload={reload} notify={notify} /></>
  return <ActivateCard inv={inv} checks={checks} shop={shop} reload={reload} notify={notify}
    onActivated={() => { if (alreadySealed(inv.slug, inv.sealed_at)) notify('Undangan aktif'); else setSeal(true) }} />
}


// A live invitation: buy add-ons later (Buku Tamu Digital, usually near the day).
function AddonCard({ inv, shop, reload, notify }) {
  const owned = inv.addons || []
  const [picked, setPicked] = useState([])
  const chosen = shop.addons.filter(a => picked.includes(a.slug))
  const total = chosen.reduce((n, a) => n + a.price, 0)
  const waiting = inv.requested_addons || []
  const waUrl = `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(
    `Halo admin Vowvella, saya sudah membayar tambahan ${namesOf(shop.addons, picked)} (${formatRp(total)}) `
    + `untuk undangan "${inv.slug}". Bukti pembayaran saya lampirkan.`)}`
  async function request() {
    try { await api.post(`/my/invitations/${inv.slug}/request-addons/`, { addons: picked }); notify('Permintaan terkirim'); setPicked([]); reload() }
    catch (e) { notify(e.response?.data?.detail || 'Gagal mengirim permintaan') }
  }
  return (
    <div className="ed-card ed-publish active">
      <h2>Undangan kalian sudah aktif</h2>
      <p className="ed-card-sub">Undangan sudah bisa dibagikan ke tamu. Masukkan daftar tamu, lalu kirim link pribadi tiap tamu lewat WhatsApp: nama mereka tampil di sampul dan terisi di RSVP.</p>
      <div className="ed-pub-step">
        <div className="ed-row-actions">
          {/* The next step after going live: the guest list and the send queue (Tamu & RSVP). */}
          <a className="ed-btn" href={`/dashboard/${inv.slug}`}>Tambah tamu &amp; kirim undangan →</a>
          <a className="ed-btn ed-btn-ghost" href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer">Lihat undangan{Icon.external}</a>
        </div>
        {owned.length > 0 && <p className="ed-pub-owned">Tambahan aktif: {namesOf(shop.addons, owned)}</p>}
        {waiting.length > 0 && <p className="ed-pub-wait">Menunggu konfirmasi admin: {namesOf(shop.addons, waiting)}.</p>}
        <AddonPicker addons={shop.addons} picked={picked} owned={owned} onToggle={slug => setPicked(p => toggle(p, slug))} />
        {picked.length > 0 && (
          <>
            <Receipt lines={chosen.map(a => ({ label: a.name, amount: a.price }))} total={total} />
            <PayMethods methods={shop.methods} notify={notify} />
            <WaButton href={waUrl} onClick={request}>Kirim bukti bayar {formatRp(total)}</WaButton>
          </>
        )}
      </div>
    </div>
  )
}

// The cover guests see first: the couple's names live on the painting when the
// theme has a text-free one, else the theme's own preview.
function GuestCover({ inv }) {
  const i = LIVE.findIndex(c => c.id === inv.theme)
  const [a, b] = orderedNames(inv.couple || {})
  if (i >= 0) return <LiveCover index={i} bride={a} groom={b} scale={5} className="ed-pub-cover" />
  const img = getTheme(inv.theme)?.previewImage
  return img ? <img className="ed-pub-cover" src={img} alt="" /> : null
}

const STAGES = [{ id: 'periksa', label: 'Periksa' }, { id: 'bayar', label: 'Bayar' }, { id: 'aktifkan', label: 'Aktifkan' }]

function ActivateCard({ inv, checks, shop, reload, notify, onActivated }) {
  const [code, setCode] = useState('')
  const [activating, setActivating] = useState(false)
  const [err, setErr] = useState('')
  const [planSlug, setPlanSlug] = useState('')
  const [picked, setPicked] = useState(() => inv.requested_addons || [])
  const [voucher, setVoucher] = useState(null)   // { voucher, prices } from VoucherBox
  const onVoucher = useCallback(data => setVoucher(data), [])
  const missing = checks.filter(c => !c.ok)
  const paidOrAsked = inv.has_activation_code || inv.activation_requested
  // Where to open: the code once it's on its way, else what's still missing, else paying.
  const [stage, setStage] = useState(() => (paidOrAsked ? 'aktifkan' : missing.length ? 'periksa' : 'bayar'))
  const plans = shop.plans
  const plan = plans.find(p => p.slug === planSlug) || plans.find(p => p.is_featured) || plans[0]
  const priceOf = p => (voucher?.voucher && voucher.prices?.[p.slug]?.discount ? voucher.prices[p.slug].final : p.price)
  const chosen = shop.addons.filter(a => picked.includes(a.slug))
  const total = (plan ? priceOf(plan) : 0) + chosen.reduce((n, a) => n + a.price, 0)
  const voucherCode = voucher?.voucher?.code
  const extras = chosen.length ? ` + tambahan ${namesOf(shop.addons, picked)}` : ''
  const waUrl = `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(plan
    ? `Halo admin Vowvella, saya sudah membayar ${plan.name}${extras} (total ${formatRp(total)}) untuk undangan "${inv.slug}"`
      + `${voucherCode ? ` dengan voucher ${voucherCode}` : ''}. Bukti pembayaran saya lampirkan. Mohon kode aktivasinya.`
    : `Halo admin Vowvella, saya ingin mengaktifkan undangan "${inv.slug}".`
  )}`
  const lines = plan ? [
    { label: plan.name, amount: plan.price },
    ...(priceOf(plan) !== plan.price ? [{ label: `Voucher ${voucherCode}`, amount: plan.price - priceOf(plan), minus: true }] : []),
    ...chosen.map(a => ({ label: a.name, amount: a.price })),
  ] : []

  // "Kirim bukti": the link opens WhatsApp with the proof message; the
  // activation request (plan and add-ons) goes to the backoffice alongside it.
  async function request() {
    try {
      await api.post(`/my/invitations/${inv.slug}/request-activation/`, { plan: plan?.slug, addons: picked })
      notify('Permintaan aktivasi terkirim'); reload(); setStage('aktifkan')
    } catch { notify('Gagal mengirim permintaan') }
  }
  async function activate() {
    setErr('')
    if (code.length < CODE_LEN) { setErr('Kode aktivasi 6 karakter. Cek pesan dari admin.'); return }
    setActivating(true)
    try { await api.post(`/my/invitations/${inv.slug}/activate/`, { code }); onActivated?.(); reload() }
    catch (e) { setErr(e.response?.status === 429 ? 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' : e.response?.data?.detail || 'Kode tidak cocok. Periksa lagi pesan dari admin.') }
    finally { setActivating(false) }
  }
  const done = { periksa: missing.length === 0, bayar: Boolean(paidOrAsked), aktifkan: false }

  return (
    <div className="ed-card ed-publish">
      <h2>Publikasikan undangan</h2>
      <p className="ed-card-sub">Bayar sekali, lalu bagikan ke semua tamu. Semua tema dan fitur, tanpa watermark.</p>
      <ol className="ed-stages" role="tablist" aria-label="Tahap publikasi">
        {STAGES.map((st, i) => (
          <li key={st.id}>
            <button type="button" role="tab" aria-selected={stage === st.id} className={done[st.id] ? 'done' : ''} onClick={() => { setErr(''); setStage(st.id) }}>
              <span aria-hidden="true">{done[st.id] ? Icon.check : i + 1}</span>{st.label}
            </button>
          </li>
        ))}
      </ol>

      {stage === 'periksa' && (
        <div className="ed-pub-step ed-pub-check" role="tabpanel">
          <GuestCover inv={inv} />
          <div>
            <p className="ed-label">{missing.length ? `${checks.length - missing.length} dari ${checks.length} bagian utama siap` : 'Semua bagian utama siap'}</p>
            <ul className="ed-checklist">
              {checks.map(c => (
                <li key={c.key} className={c.ok ? 'ok' : ''}>
                  <span aria-hidden="true">{c.ok ? Icon.check : ''}</span>
                  {c.ok ? c.label : <button type="button" onClick={() => goTo(c.target)}>{c.label}</button>}
                </li>
              ))}
            </ul>
            <p className="ed-hint">{missing.length ? 'Kalian tetap bisa bayar sekarang dan melengkapinya nanti.' : 'Sampul di samping yang pertama dilihat tamu.'}</p>
            <button type="button" className="ed-btn" onClick={() => setStage(paidOrAsked ? 'aktifkan' : 'bayar')}>{paidOrAsked ? 'Ke Aktifkan' : 'Lanjut ke Bayar'}{Icon.arrow}</button>
          </div>
        </div>
      )}

      {stage === 'bayar' && (
        <div className="ed-pub-step" role="tabpanel">
          {inv.activation_requested && <p className="ed-pub-wait"><b>Bukti bayar sudah dikirim.</b> Admin sedang mengecek; kode aktivasi dikirim lewat WhatsApp.</p>}
          {plans.length > 1 && (
            <div className="ed-pub-plans" role="radiogroup" aria-label="Paket">
              {plans.map(p => (
                <button type="button" key={p.slug} role="radio" aria-checked={p.slug === plan?.slug}
                  className={`ed-pub-plan ${p.slug === plan?.slug ? 'on' : ''}`} onClick={() => setPlanSlug(p.slug)}>
                  <b>{p.name}</b>
                  <span>{priceOf(p) !== p.price && <s>{formatRp(p.price)}</s>} {formatRp(priceOf(p))}</span>
                </button>
              ))}
            </div>
          )}
          <AddonPicker addons={shop.addons} picked={picked} onToggle={slug => setPicked(p => toggle(p, slug))} />
          <VoucherBox slug={inv.slug} onChange={onVoucher} />
          {plan && <Receipt lines={lines} total={total} />}
          <ol className="ed-howpay" aria-label="Cara bayar">
            <li>Bayar lewat QRIS atau transfer ke tujuan di bawah.</li>
            <li>Kirim bukti bayar ke admin lewat WhatsApp.</li>
            <li>Masukkan kode aktivasi dari admin di tahap Aktifkan.</li>
          </ol>
          <PayMethods methods={shop.methods} notify={notify} />
          <WaButton href={waUrl} onClick={request}>{inv.activation_requested ? 'Kirim ulang bukti lewat WhatsApp' : `Kirim bukti bayar ${formatRp(total)}`}</WaButton>
          <p className="ed-hint">WhatsApp terbuka dengan pesan untuk admin. Lampirkan bukti transfer, lalu kirim.</p>
        </div>
      )}

      {stage === 'aktifkan' && (
        <div className="ed-pub-step" role="tabpanel">
          {inv.has_activation_code
            ? <p className="ed-pub-ready">Admin sudah menerbitkan kode. Cek WhatsApp, lalu masukkan di bawah.</p>
            : inv.activation_requested
              ? <p className="ed-pub-wait"><b>Menunggu konfirmasi admin.</b> Kode aktivasi dikirim lewat WhatsApp setelah pembayaran dicek.</p>
              : <p className="ed-hint">Kode aktivasi dikirim admin setelah pembayaran. Belum bayar? <button type="button" className="ed-linkbtn" onClick={() => setStage('bayar')}>Ke tahap Bayar</button></p>}
          <label className="ed-label" htmlFor="pub-code-0">Kode aktivasi</label>
          <CodeBoxes value={code} onChange={v => { setCode(v); setErr('') }} onEnter={activate} invalid={Boolean(err)} idPrefix="pub-code" />
          <p className="ed-hint">Tempel seluruh pesan admin di kotak mana pun: kodenya terisi sendiri.</p>
          <button className="ed-btn" onClick={activate} disabled={activating}>{activating ? 'Memeriksa…' : 'Aktifkan undangan'}</button>
          {err && <p className="ed-pub-err" role="alert">{err}</p>}
        </div>
      )}
    </div>
  )
}
