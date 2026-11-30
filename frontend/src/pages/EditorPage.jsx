import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api/client.js'
import { logout as logoutSession } from '../api/session.js'
import { invitationUrl } from '../utils/publicUrl.js'
import { getTheme, selectableThemes, themeName } from '../themes/registry.js'
import { makeT, variantOptions, variantMeta } from '../copy/copy.js'
import { EVENT_TIMEZONES, TZ_LABEL, fromLocalInput, toLocalInputValue } from '../utils/dates.js'
import scriptureData from '../copy/scripture.json'

// Packs that offer photo filters declare them in their theme.json (tiny files,
// bundled eagerly so the editor can decide without loading a pack).
const PACK_MANIFESTS = Object.fromEntries(
  Object.entries(import.meta.glob('../themes/packs/*/theme.json', { eager: true, import: 'default' }))
    .map(([path, manifest]) => [path.split('/').at(-2), manifest]),
)
const FILTER_LABELS = { none: 'Asli', 'soft-warm': 'Hangat lembut', bw: 'Hitam putih' }
const photoFiltersFor = themeId => {
  const entry = getTheme(themeId)
  return entry?.kind === 'pack' ? PACK_MANIFESTS[entry.pack.dir]?.photoFilters || [] : []
}
import ImageCropper from '../components/ui/ImageCropper.jsx'
import { compressImage } from '../utils/compressImage.js'
import { formatRp } from '../brand/plans.js'
import { normaliseCode, voucherLabel } from '../utils/vouchers.js'
import '../brand/brand.css'
import './Editor.css'
import { copyText } from '../utils/clipboard.js'
import { Icon } from '../brand/icons.jsx'
import EditorHeader from './editor/Header.jsx'

const ADMIN_WA = import.meta.env.VITE_ADMIN_WHATSAPP_NUMBER || '628123456789'


/* ---------------- Invitation fields ---------------- */
// Each card edits a few invitation fields and saves only those (PATCH is partial).
function useInvForm(inv, keys, { reload, notify, done }) {
  const [f, setF] = useState(() => Object.fromEntries(keys.map(([k, fallback]) => [k, inv[k] ?? fallback])))
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))
  async function save(extra = {}) {
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(f).forEach(([k, v]) => fd.append(k, v))
      for (const [k, v] of Object.entries(extra)) if (v) fd.append(k, v)
      await api.patch(`/my/invitations/${inv.slug}/`, fd)
      notify(done)
      reload()
      return true
    } catch { notify('Gagal menyimpan'); return false } finally { setSaving(false) }
  }
  return { f, set, save, saving }
}

function SaveRow({ onClick, saving, label }) {
  return (
    <div className="ed-save-row">
      <button className="ed-btn" onClick={onClick} disabled={saving}>{saving ? 'Menyimpan…' : label}</button>
    </div>
  )
}

/* Tema & tampilan: theme, photo filter, hero photo, music. */
function ThemeSection({ inv, reload, notify }) {
  const { f, set, save, saving } = useInvForm(inv, [['theme', ''], ['photo_filter', 'none']], { reload, notify, done: 'Tampilan tersimpan' })
  const [music, setMusic] = useState(null)
  const [heroPhoto, setHeroPhoto] = useState(null)
  const [presets, setPresets] = useState([])
  const [presetId, setPresetId] = useState(inv.music_preset || '')

  useEffect(() => { api.get('/music-presets/').then(res => setPresets(res.data)).catch(() => {}) }, [])

  async function pickPreset(id) {
    setPresetId(id)
    try { await api.post(`/my/invitations/${inv.slug}/music-preset/`, { preset_id: id || null }); notify(id ? 'Musik dipilih' : 'Musik preset dilepas'); reload() }
    catch { notify('Gagal memilih musik') }
  }
  async function onSave() {
    const ok = await save({ music_file: music, hero_photo: heroPhoto && await compressImage(heroPhoto, 1800, 0.82) })
    if (ok) { setMusic(null); setHeroPhoto(null) }
  }

  return (
    <div className="ed-card">
      <h2>Tema &amp; tampilan</h2>
      <p className="ed-card-sub">Tema lukisan, filter foto, foto sampul, dan musik latar.</p>
      <div className="ed-field">
        <label htmlFor="set-theme">Tema</label>
        <select id="set-theme" className="ed-select" value={f.theme} onChange={e => set('theme', e.target.value)}>
          {/* A theme that's since been retired stays selected (and kept on save) but isn't offered to switch back to. */}
          {!selectableThemes().some(t => t.id === inv.theme) && (
            <option value={inv.theme}>{themeName(inv.theme)} (tema lama)</option>
          )}
          {selectableThemes().map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      {photoFiltersFor(f.theme).length > 0 && (
        <div className="ed-field">
          <label htmlFor="set-filter">Filter foto</label>
          <select id="set-filter" className="ed-select" value={f.photo_filter} onChange={e => set('photo_filter', e.target.value)}>
            {photoFiltersFor(f.theme).map(v => <option key={v} value={v}>{FILTER_LABELS[v] || v}</option>)}
          </select>
          <p className="ed-hint">Berlaku untuk semua foto di undangan.</p>
        </div>
      )}
      <div className="ed-field">
        <label htmlFor="set-hero">Foto hero {inv.hero_photo && <a href={inv.hero_photo} target="_blank" rel="noopener noreferrer" className="ed-label-link">(foto saat ini)</a>}</label>
        <input id="set-hero" className="ed-file" type="file" accept="image/*" onChange={e => setHeroPhoto(e.target.files[0] || null)} />
        <p className="ed-hint">Tampil penuh di awal undangan, setelah sampul dibuka.</p>
      </div>
      {presets.length > 0 && (
        <div className="ed-field">
          <label htmlFor="set-preset">Musik latar</label>
          <select id="set-preset" className="ed-select" value={presetId} onChange={e => pickPreset(e.target.value)}>
            <option value="">Tidak ada / pakai file unggahan</option>
            {presets.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
      )}
      <div className="ed-field">
        <label htmlFor="set-music">{presets.length > 0 ? 'Atau unggah musik sendiri' : 'Musik latar'} {inv.music_file && <a href={inv.music_file} target="_blank" rel="noopener noreferrer" className="ed-label-link">(file saat ini)</a>}</label>
        <input id="set-music" className="ed-file" type="file" accept="audio/*" onChange={e => setMusic(e.target.files[0] || null)} />
      </div>
      <SaveRow onClick={onSave} saving={saving} label="Simpan tampilan" />
    </div>
  )
}

/* Teks & ayat: language style, opening and closing texts, the verse. */
function TextSection({ inv, reload, notify }) {
  const { f, set, save, saving } = useInvForm(inv, [
    ['copy_variant', 'umum'], ['opening_text', ''], ['closing_text', ''],
    ['scripture_mode', 'default'], ['scripture_ref', ''], ['scripture_text', ''],
  ], { reload, notify, done: 'Teks tersimpan' })
  // Placeholders show what guests see when a field is left empty: the variant's defaults.
  const tv = makeT(f.copy_variant)
  const defaultVerse = scriptureData.entries.find(e => e.id === variantMeta(f.copy_variant)._scripture)
  return (
    <div className="ed-card">
      <h2>Teks &amp; ayat</h2>
      <p className="ed-card-sub">Gaya bahasa, salam pembuka dan penutup, serta ayat atau kutipan.</p>
      <div className="ed-field">
        <label htmlFor="set-variant">Gaya bahasa undangan</label>
        <select id="set-variant" className="ed-select" value={f.copy_variant} onChange={e => set('copy_variant', e.target.value)}>
          {variantOptions().map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
        <p className="ed-hint">Mengatur salam, nama acara, dan ayat bawaan.</p>
      </div>
      <div className="ed-field">
        <label htmlFor="set-opening">Teks pembuka</label>
        <textarea id="set-opening" className="ed-textarea" value={f.opening_text} onChange={e => set('opening_text', e.target.value)} placeholder={tv('greeting.default')} />
        <p className="ed-hint">Kosongkan untuk memakai teks bawaan.</p>
      </div>
      <div className="ed-field">
        <label htmlFor="set-closing">Teks penutup</label>
        <textarea id="set-closing" className="ed-textarea" value={f.closing_text} onChange={e => set('closing_text', e.target.value)} placeholder={tv('closing.default')} />
        <p className="ed-hint">Kosongkan untuk memakai teks bawaan.</p>
      </div>
      <div className="ed-field">
        <label htmlFor="set-scripture">Ayat / kutipan</label>
        <select id="set-scripture" className="ed-select" value={f.scripture_mode} onChange={e => set('scripture_mode', e.target.value)}>
          <option value="default" disabled={!defaultVerse}>{defaultVerse ? `Bawaan: ${defaultVerse.ref}` : 'Bawaan (tidak ada untuk gaya ini)'}</option>
          <option value="custom">Tulis sendiri</option>
          <option value="none">Tanpa ayat</option>
        </select>
      </div>
      {f.scripture_mode === 'custom' && (
        <>
          <div className="ed-field">
            <label htmlFor="set-scripture-ref">Sumber</label>
            <input id="set-scripture-ref" className="ed-input" value={f.scripture_ref} onChange={e => set('scripture_ref', e.target.value)} placeholder="mis. Kolose 3:14" />
          </div>
          <div className="ed-field">
            <label htmlFor="set-scripture-text">Teks ayat / kutipan</label>
            <textarea id="set-scripture-text" className="ed-textarea" value={f.scripture_text} onChange={e => set('scripture_text', e.target.value)} />
          </div>
        </>
      )}
      <SaveRow onClick={() => save()} saving={saving} label="Simpan teks" />
    </div>
  )
}

/* Info untuk tamu (under Acara): the date, dress code and live stream. */
function GuestInfoCard({ inv, reload, notify }) {
  const { f, set, save, saving } = useInvForm(inv, [['wedding_date', ''], ['dress_code', ''], ['livestream_url', '']],
    { reload, notify, done: 'Info acara tersimpan' })
  return (
    <div className="ed-card">
      <h2>Info untuk tamu</h2>
      <p className="ed-card-sub">Tanggal di sampul, dress code, dan siaran langsung.</p>
      <div className="ed-row2">
        <div className="ed-field">
          <label htmlFor="set-date">Tanggal pernikahan</label>
          <input id="set-date" className="ed-input" type="date" value={f.wedding_date} onChange={e => set('wedding_date', e.target.value)} />
          <p className="ed-hint">Tampil di sampul. Masa aktif undangan dihitung dari tanggal ini.</p>
        </div>
        <div className="ed-field">
          <label htmlFor="set-dress">Dress code</label>
          <input id="set-dress" className="ed-input" value={f.dress_code} onChange={e => set('dress_code', e.target.value)} placeholder="mis. Batik / Earth tone / Formal" />
          <p className="ed-hint">Untuk semua acara. Dress code per acara diisi di atas.</p>
        </div>
      </div>
      <div className="ed-field">
        <label htmlFor="set-live">Link live streaming</label>
        <input id="set-live" className="ed-input" type="url" inputMode="url" value={f.livestream_url} onChange={e => set('livestream_url', e.target.value)} placeholder="https://youtube.com/watch?v=…" />
      </div>
      <SaveRow onClick={() => save()} saving={saving} label="Simpan info" />
    </div>
  )
}

/* Kado (under Amplop): wishlist, the address for gifts, gift confirmations. */
function GiftExtrasCard({ inv, reload, notify }) {
  const { f, set, save, saving } = useInvForm(inv, [
    ['wishlist_url', ''], ['gift_recipient', ''], ['gift_address', ''], ['gift_phone', ''], ['gift_confirm', true],
  ], { reload, notify, done: 'Info kado tersimpan' })
  return (
    <div className="ed-card">
      <h2>Kado</h2>
      <p className="ed-card-sub">Wishlist, alamat kirim hadiah, dan konfirmasi kado dari tamu.</p>
      <div className="ed-field">
        <label htmlFor="set-wishlist">Link wishlist / gift registry</label>
        <input id="set-wishlist" className="ed-input" type="url" inputMode="url" value={f.wishlist_url} onChange={e => set('wishlist_url', e.target.value)} placeholder="https://tokopedia.link/… atau registry kalian" />
      </div>
      <div className="ed-field ed-stack">
        <label htmlFor="set-gift-address">Alamat kirim hadiah</label>
        <input id="set-gift-recipient" className="ed-input" aria-label="Nama penerima" value={f.gift_recipient} onChange={e => set('gift_recipient', e.target.value)} placeholder="Nama penerima" />
        <textarea id="set-gift-address" className="ed-textarea" value={f.gift_address} onChange={e => set('gift_address', e.target.value)} placeholder="Jalan, nomor, RT/RW, kelurahan, kota, kode pos" />
        <input id="set-gift-phone" className="ed-input" type="tel" inputMode="tel" aria-label="Nomor HP penerima" value={f.gift_phone} onChange={e => set('gift_phone', e.target.value)} placeholder="Nomor HP penerima" />
        <p className="ed-hint">Alamat ini terlihat oleh semua tamu.</p>
      </div>
      <div className="ed-field">
        <label className="ed-check" htmlFor="set-gift-confirm">
          <input id="set-gift-confirm" type="checkbox" checked={f.gift_confirm} onChange={e => set('gift_confirm', e.target.checked)} />
          Tamu bisa mengonfirmasi hadiah yang sudah dikirim
        </label>
        <p className="ed-hint">Muncul di bawah amplop digital. Daftarnya ada di tab "Kado" pada halaman Tamu &amp; RSVP.</p>
      </div>
      <SaveRow onClick={() => save()} saving={saving} label="Simpan info kado" />
    </div>
  )
}

/* ---------------- Couple ---------------- */
const PERSON_KEYS = ['name', 'parents', 'bio', 'child_order', 'father', 'father_deceased', 'mother', 'mother_deceased', 'instagram']

function PersonFields({ person, label, f, set, photo, onPhoto }) {
  const id = k => `cpl-${person}-${k}`
  const v = k => f[`${person}_${k}`]
  const on = k => e => set(`${person}_${k}`, e.target.type === 'checkbox' ? e.target.checked : e.target.value)
  return (
    <div>
      <div className="ed-field"><label htmlFor={id('name')}>Nama {label}</label><input id={id('name')} className="ed-input" value={v('name')} onChange={on('name')} /></div>
      <div className="ed-field"><label htmlFor={id('order')}>Anak ke- (opsional)</label><input id={id('order')} className="ed-input" value={v('child_order')} onChange={on('child_order')} placeholder="pertama, kedua, bungsu" /></div>
      <div className="ed-field"><label htmlFor={id('father')}>Nama ayah</label><input id={id('father')} className="ed-input" value={v('father')} onChange={on('father')} placeholder="tanpa &quot;Bapak&quot;" />
        <label className="ed-check"><input type="checkbox" checked={Boolean(v('father_deceased'))} onChange={on('father_deceased')} /> Sudah wafat (Alm.)</label>
      </div>
      <div className="ed-field"><label htmlFor={id('mother')}>Nama ibu</label><input id={id('mother')} className="ed-input" value={v('mother')} onChange={on('mother')} placeholder="tanpa &quot;Ibu&quot;" />
        <label className="ed-check"><input type="checkbox" checked={Boolean(v('mother_deceased'))} onChange={on('mother_deceased')} /> Sudah wafat (Almh.)</label>
      </div>
      {!v('father') && !v('mother') && (
        <div className="ed-field"><label htmlFor={id('parents')}>Atau tulis bebas</label><input id={id('parents')} className="ed-input" value={v('parents')} onChange={on('parents')} placeholder="Bapak … & Ibu …" /></div>
      )}
      <div className="ed-field"><label htmlFor={id('ig')}>Instagram (opsional)</label><input id={id('ig')} className="ed-input" value={v('instagram')} onChange={on('instagram')} placeholder="@username" /></div>
      <div className="ed-field"><label htmlFor={id('bio')}>Bio (opsional)</label><textarea id={id('bio')} className="ed-textarea" value={v('bio')} onChange={on('bio')} /></div>
      <div className="ed-field"><label htmlFor={id('photo')}>Foto</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          {photo && <img className="ed-thumb" src={photo} alt={`Foto ${label}`} />}
          <input id={id('photo')} className="ed-file" type="file" accept="image/*" onChange={e => e.target.files[0] && onPhoto(e.target.files[0])} />
        </div>
      </div>
    </div>
  )
}

function CoupleSection({ inv, reload, notify }) {
  const c = inv.couple || {}
  const [f, setF] = useState(() => Object.fromEntries(['bride', 'groom'].flatMap(person =>
    PERSON_KEYS.map(k => [`${person}_${k}`, c[`${person}_${k}`] ?? (k.endsWith('deceased') ? false : '')]))))
  const [photos, setPhotos] = useState({ bride_photo: null, groom_photo: null })
  const [previews, setPreviews] = useState({})
  const [cropping, setCropping] = useState(null)
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(f).forEach(([k, v]) => fd.append(k, v))
      if (photos.bride_photo) fd.append('bride_photo', photos.bride_photo)
      if (photos.groom_photo) fd.append('groom_photo', photos.groom_photo)
      await api.put(`/my/invitations/${inv.slug}/couple/`, fd)
      notify('Data mempelai tersimpan')
      reload()
    } catch (e) {
      notify(Object.values(e.response?.data || {}).flat()[0] || 'Gagal menyimpan')
    } finally { setSaving(false) }
  }

  return (
    <div className="ed-card">
      <h2>Mempelai</h2>
      <p className="ed-card-sub">Nama, orang tua, bio, dan foto kedua mempelai.</p>
      <div className="ed-row2">
        <PersonFields person="bride" label="mempelai wanita" f={f} set={set} photo={previews.bride_photo || c.bride_photo} onPhoto={file => setCropping({ field: 'bride_photo', file })} />
        <PersonFields person="groom" label="mempelai pria" f={f} set={set} photo={previews.groom_photo || c.groom_photo} onPhoto={file => setCropping({ field: 'groom_photo', file })} />
      </div>
      <div className="ed-save-row"><button className="ed-btn" onClick={save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Mempelai'}</button></div>

      {cropping && (
        <ImageCropper
          file={cropping.file}
          onCancel={() => setCropping(null)}
          onDone={cropped => {
            setPhotos(p => ({ ...p, [cropping.field]: cropped }))
            setPreviews(pv => ({ ...pv, [cropping.field]: URL.createObjectURL(cropped) }))
            setCropping(null)
          }}
        />
      )}
    </div>
  )
}

/* ---------------- Events ---------------- */
const EVENT_TYPES = ['akad', 'pemberkatan', 'sakramen', 'resepsi', 'adat', 'ngunduh_mantu', 'lainnya']
const LAST_TZ_KEY = 'dg:lastEventTz'
const lastTz = () => { try { return localStorage.getItem(LAST_TZ_KEY) || 'Asia/Jakarta' } catch { return 'Asia/Jakarta' } }

// Server times are instants; the editor shows and edits them as wall-clock
// time in each event's own zone (WIB / WITA / WIT).
const toDraft = e => ({
  ...e, startLocal: toLocalInputValue(e.start, e.timezone), endLocal: toLocalInputValue(e.end, e.timezone),
  groups: e.groups || [], restricted: (e.groups || []).length > 0,
})

// "Siapa yang melihat acara ini": everyone, or only some guest groups (e.g.
// akad for Keluarga, or reception sessions by group). Groups come from the
// guest list; a name can also be typed before the guests are added.
function EventAudience({ it, i, update, knownGroups }) {
  const [draft, setDraft] = useState('')
  const options = [...new Set([...knownGroups, ...it.groups])]
  const toggle = name => update(i, 'groups', it.groups.includes(name) ? it.groups.filter(g => g !== name) : [...it.groups, name])
  function addTyped() {
    const name = draft.trim().split(/\s+/).join(' ')
    if (name && !it.groups.some(g => g.toLowerCase() === name.toLowerCase())) update(i, 'groups', [...it.groups, name])
    setDraft('')
  }
  return (
    <div className="ed-field">
      <label>Siapa yang melihat acara ini</label>
      <div className="ed-aud">
        <label className="ed-check"><input type="radio" name={`evt-${i}-aud`} checked={!it.restricted} onChange={() => update(i, 'restricted', false)} /> Semua tamu</label>
        <label className="ed-check"><input type="radio" name={`evt-${i}-aud`} checked={it.restricted} onChange={() => update(i, 'restricted', true)} /> Hanya grup tertentu</label>
      </div>
      {it.restricted && (
        <div className="ed-aud-groups">
          {options.length === 0 && <p className="ed-hint">Belum ada grup di daftar tamu. Ketik nama grup, mis. "Keluarga" atau "Sesi 1".</p>}
          {options.map(name => (
            <label key={name} className="ed-check ed-aud-chip">
              <input type="checkbox" checked={it.groups.includes(name)} onChange={() => toggle(name)} /> {name}
            </label>
          ))}
          <input className="ed-input ed-aud-new" value={draft} onChange={e => setDraft(e.target.value)} placeholder="+ grup lain, tekan Enter"
            aria-label="Tambah grup" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTyped() } }} onBlur={addTyped} />
          <p className="ed-hint">Hanya tamu di grup terpilih yang melihat acara ini lewat link pribadinya. Link umum dan pesan grup WhatsApp hanya menampilkan acara untuk semua tamu.</p>
        </div>
      )}
    </div>
  )
}

function EventsSection({ inv, reload, notify }) {
  const t = makeT(inv.copy_variant)
  const [items, setItems] = useState(inv.events.map(toDraft))
  useEffect(() => { setItems(inv.events.map(toDraft)) }, [inv])
  const [guestGroups, setGuestGroups] = useState([])
  useEffect(() => {
    api.get(`/invitations/${inv.slug}/guests/`)
      .then(res => setGuestGroups([...new Set((res.data.guests || []).map(g => g.group.trim()).filter(Boolean))].sort()))
      .catch(() => {})
  }, [inv.slug])

  const update = (i, k, v) => setItems(arr => arr.map((it, j) => j === i ? { ...it, [k]: v } : it))
  const addDraft = (type = 'resepsi') => setItems(arr => [...arr, {
    event_type: type, title: '', startLocal: '', endLocal: '', timezone: arr.at(-1)?.timezone || lastTz(),
    venue_name: '', address: '', maps_link: '', dress_code: '', is_primary: arr.length === 0,
    groups: [], restricted: false,
  }])
  // The variant's usual events that aren't in the list yet, as one-click adds.
  const suggestions = (variantMeta(inv.copy_variant)._defaultEvents || []).filter(type => !items.some(it => it.event_type === type))

  async function move(i, dir) {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    const arr = [...items]
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    setItems(arr)
    const updates = arr.map((it, idx) => ({ it, idx })).filter(({ it, idx }) => it.id && it.order !== idx)
    if (!updates.length) return
    try {
      await Promise.all(updates.map(({ it, idx }) => api.patch(`/my/invitations/${inv.slug}/events/${it.id}/`, { order: idx })))
      reload()
    } catch { notify('Gagal mengubah urutan') }
  }

  async function saveOne(it, i) {
    if (!it.startLocal) { notify('Isi tanggal & waktu mulai'); return }
    if (it.restricted && it.groups.length === 0) { notify('Pilih minimal satu grup, atau pilih "Semua tamu"'); return }
    const payload = {
      event_type: it.event_type, title: it.title, timezone: it.timezone,
      start: fromLocalInput(it.startLocal, it.timezone), end: it.endLocal ? fromLocalInput(it.endLocal, it.timezone) : null,
      venue_name: it.venue_name, address: it.address, maps_link: it.maps_link, dress_code: it.dress_code,
      is_primary: it.is_primary, order: it.id ? it.order : i, groups: it.restricted ? it.groups : [],
    }
    try {
      if (it.id) await api.put(`/my/invitations/${inv.slug}/events/${it.id}/`, payload)
      else await api.post(`/my/invitations/${inv.slug}/events/`, payload)
      try { localStorage.setItem(LAST_TZ_KEY, it.timezone) } catch { /* private mode */ }
      notify('Acara tersimpan'); reload()
    } catch (e) {
      const data = e.response?.data || {}
      notify(Object.values(data).flat()[0] || 'Gagal menyimpan acara')
    }
  }
  async function delOne(it, i) {
    if (it.id) {
      if (!window.confirm('Hapus acara ini?')) return
      try { await api.delete(`/my/invitations/${inv.slug}/events/${it.id}/`); notify('Acara dihapus'); reload() } catch { notify('Gagal menghapus') }
    } else setItems(arr => arr.filter((_, j) => j !== i))
  }

  return (
    <div className="ed-card">
      <h2>Rangkaian Acara</h2>
      <p className="ed-card-sub">Semua acara pernikahan kalian. Hitung mundur mengarah ke acara utama.</p>
      {items.length === 0 && <p className="ed-empty">Belum ada acara.</p>}
      {items.map((it, i) => (
        <div className="ed-item" key={it.id || `new-${i}`}>
          <div className="ed-item-head">
            <strong>{it.title || t(`events.type.${it.event_type}`)}{it.restricted && it.groups.length > 0 && <small className="ed-aud-tag"> · {it.groups.join(', ')}</small>}</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div className="ed-reorder">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naik">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Turun">↓</button>
              </div>
              <button className="ed-mini ed-btn-danger" onClick={() => delOne(it, i)}>Hapus</button>
            </div>
          </div>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`evt-${i}-type`}>Jenis acara</label>
              <select id={`evt-${i}-type`} className="ed-select" value={it.event_type} onChange={e => update(i, 'event_type', e.target.value)}>
                {EVENT_TYPES.map(type => <option key={type} value={type}>{t(`events.type.${type}`)}</option>)}
              </select>
            </div>
            <div className="ed-field"><label htmlFor={`evt-${i}-title`}>Nama sendiri (opsional)</label>
              <input id={`evt-${i}-title`} className="ed-input" value={it.title} onChange={e => update(i, 'title', e.target.value)} placeholder="mis. Mappacci, Siraman, Midodareni" />
            </div>
          </div>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`evt-${i}-start`}>Mulai</label><input id={`evt-${i}-start`} className="ed-input" type="datetime-local" value={it.startLocal} onChange={e => update(i, 'startLocal', e.target.value)} /></div>
            <div className="ed-field"><label htmlFor={`evt-${i}-end`}>Selesai (kosongkan = "s.d. selesai")</label><input id={`evt-${i}-end`} className="ed-input" type="datetime-local" value={it.endLocal} onChange={e => update(i, 'endLocal', e.target.value)} /></div>
          </div>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`evt-${i}-tz`}>Zona waktu</label>
              <select id={`evt-${i}-tz`} className="ed-select" value={it.timezone} onChange={e => update(i, 'timezone', e.target.value)}>
                {EVENT_TIMEZONES.map(tz => <option key={tz} value={tz}>{TZ_LABEL[tz]} ({tz})</option>)}
              </select>
            </div>
            <div className="ed-field"><label htmlFor={`evt-${i}-primary`}>Acara utama</label>
              <label className="ed-check"><input id={`evt-${i}-primary`} type="radio" name="primary-event" checked={Boolean(it.is_primary)} onChange={() => setItems(arr => arr.map((x, j) => ({ ...x, is_primary: j === i })))} /> Hitung mundur ke acara ini</label>
            </div>
          </div>
          <div className="ed-field"><label htmlFor={`evt-${i}-venue`}>Nama tempat</label><input id={`evt-${i}-venue`} className="ed-input" value={it.venue_name} onChange={e => update(i, 'venue_name', e.target.value)} /></div>
          <div className="ed-field"><label htmlFor={`evt-${i}-addr`}>Alamat</label><textarea id={`evt-${i}-addr`} className="ed-textarea" value={it.address} onChange={e => update(i, 'address', e.target.value)} /></div>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`evt-${i}-maps`}>Link Google Maps atau koordinat</label><input id={`evt-${i}-maps`} className="ed-input" value={it.maps_link} onChange={e => update(i, 'maps_link', e.target.value)} placeholder="https://maps.app.goo.gl/… atau -7.80, 110.36" /></div>
            <div className="ed-field"><label htmlFor={`evt-${i}-dress`}>Dress code (opsional)</label><input id={`evt-${i}-dress`} className="ed-input" value={it.dress_code} onChange={e => update(i, 'dress_code', e.target.value)} /></div>
          </div>
          <EventAudience it={it} i={i} update={update} knownGroups={guestGroups} />
          <button className="ed-btn ed-btn-sm" onClick={() => saveOne(it, i)}>Simpan Acara</button>
        </div>
      ))}
      <div className="ed-add-row">
        {suggestions.map(type => (
          <button key={type} className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => addDraft(type)}>+ {t(`events.type.${type}`)}</button>
        ))}
        <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => addDraft('lainnya')}>+ Acara lain</button>
      </div>
    </div>
  )
}

/* ---------------- Stories ---------------- */
function StoriesSection({ inv, reload, notify }) {
  const [items, setItems] = useState(inv.stories)
  useEffect(() => setItems(inv.stories), [inv])
  const update = (i, k, v) => setItems(arr => arr.map((it, j) => j === i ? { ...it, [k]: v } : it))
  const addDraft = () => setItems(arr => [...arr, { title: '', description: '', date: '', order: arr.length }])

  async function move(i, dir) {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    const arr = [...items]
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    setItems(arr)
    const updates = arr.map((it, idx) => ({ it, idx })).filter(({ it, idx }) => it.id && it.order !== idx)
    if (!updates.length) return
    try {
      await Promise.all(updates.map(({ it, idx }) => api.patch(`/my/invitations/${inv.slug}/stories/${it.id}/`, { order: idx })))
      reload()
    } catch { notify('Gagal mengubah urutan') }
  }

  async function saveOne(it) {
    const payload = { ...it, date: it.date || null }
    try {
      if (it.id) await api.put(`/my/invitations/${inv.slug}/stories/${it.id}/`, payload)
      else await api.post(`/my/invitations/${inv.slug}/stories/`, payload)
      notify('Kisah tersimpan'); reload()
    } catch { notify('Gagal menyimpan') }
  }
  async function delOne(it, i) {
    if (it.id) {
      if (!window.confirm('Hapus kisah ini?')) return
      try { await api.delete(`/my/invitations/${inv.slug}/stories/${it.id}/`); notify('Kisah dihapus'); reload() } catch { notify('Gagal menghapus') }
    } else setItems(arr => arr.filter((_, j) => j !== i))
  }

  return (
    <div className="ed-card">
      <h2>Kisah Cinta</h2>
      <p className="ed-card-sub">Perjalanan cinta kalian (opsional).</p>
      {items.length === 0 && <p className="ed-empty">Belum ada kisah.</p>}
      {items.map((it, i) => (
        <div className="ed-item" key={it.id || `new-${i}`}>
          <div className="ed-item-head"><strong>{it.title || 'Kisah baru'}</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <div className="ed-reorder">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naik">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Turun">↓</button>
              </div>
              <button className="ed-mini ed-btn-danger" onClick={() => delOne(it, i)}>Hapus</button>
            </div>
          </div>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`sty-${i}-title`}>Judul</label><input id={`sty-${i}-title`} className="ed-input" value={it.title} onChange={e => update(i, 'title', e.target.value)} /></div>
            <div className="ed-field"><label htmlFor={`sty-${i}-date`}>Tanggal (opsional)</label><input id={`sty-${i}-date`} className="ed-input" type="date" value={it.date || ''} onChange={e => update(i, 'date', e.target.value)} /></div>
          </div>
          <div className="ed-field"><label htmlFor={`sty-${i}-desc`}>Cerita</label><textarea id={`sty-${i}-desc`} className="ed-textarea" value={it.description} onChange={e => update(i, 'description', e.target.value)} /></div>
          <button className="ed-btn ed-btn-sm" onClick={() => saveOne(it)}>Simpan Kisah</button>
        </div>
      ))}
      <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={addDraft}>+ Tambah Kisah</button>
    </div>
  )
}

/* ---------------- Gallery ---------------- */
function GallerySection({ inv, reload, notify }) {
  const [file, setFile] = useState(null)
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false)

  async function upload() {
    if (!file) return
    setBusy(true)
    try {
      const compressed = await compressImage(file)
      const fd = new FormData()
      fd.append('image', compressed); fd.append('caption', caption); fd.append('order', inv.photos.length)
      await api.post(`/my/invitations/${inv.slug}/photos/`, fd)
      setFile(null); setCaption(''); notify('Foto diunggah'); reload()
    } catch { notify('Gagal mengunggah') } finally { setBusy(false) }
  }
  async function del(id) {
    if (!window.confirm('Hapus foto ini?')) return
    try { await api.delete(`/my/invitations/${inv.slug}/photos/${id}/`); notify('Foto dihapus'); reload() } catch { notify('Gagal menghapus') }
  }
  async function move(i, dir) {
    const arr = [...inv.photos]
    const j = i + dir
    if (j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    const updates = arr.map((p, idx) => ({ p, idx })).filter(({ p, idx }) => p.order !== idx)
    if (!updates.length) return
    try {
      await Promise.all(updates.map(({ p, idx }) => api.patch(`/my/invitations/${inv.slug}/photos/${p.id}/`, { order: idx })))
      reload()
    } catch { notify('Gagal mengubah urutan') }
  }

  return (
    <div className="ed-card">
      <h2>Galeri</h2>
      <p className="ed-card-sub">Foto prewedding dan momen kalian.</p>
      {inv.photos.length > 0 && (
        <div className="ed-gallery-grid">
          {inv.photos.map((p, idx) => (
            <div className="ed-gallery-cell" key={p.id}>
              <img src={p.image} alt={p.caption || ''} />
              <button className="ed-gallery-del" onClick={() => del(p.id)} aria-label="Hapus">×</button>
              <div className="ed-gallery-move">
                <button onClick={() => move(idx, -1)} disabled={idx === 0} aria-label="Geser kiri">‹</button>
                <button onClick={() => move(idx, 1)} disabled={idx === inv.photos.length - 1} aria-label="Geser kanan">›</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="ed-field"><label htmlFor="gal-file">Tambah foto</label><input id="gal-file" className="ed-file" type="file" accept="image/*" onChange={e => setFile(e.target.files[0] || null)} /></div>
      <div className="ed-field"><label htmlFor="gal-caption">Keterangan (opsional)</label><input id="gal-caption" className="ed-input" value={caption} onChange={e => setCaption(e.target.value)} /></div>
      <button className="ed-btn ed-btn-sm" onClick={upload} disabled={busy || !file}>{busy ? 'Mengunggah…' : 'Unggah Foto'}</button>
    </div>
  )
}

/* ---------------- Gifts ---------------- */
function GiftsSection({ inv, reload, notify }) {
  const [items, setItems] = useState(inv.bank_accounts)
  const [qris, setQris] = useState({})
  useEffect(() => setItems(inv.bank_accounts), [inv])
  const update = (i, k, v) => setItems(arr => arr.map((it, j) => j === i ? { ...it, [k]: v } : it))
  const addDraft = () => setItems(arr => [...arr, { account_type: 'bank', bank_name: '', account_number: '', account_name: '', order: arr.length }])

  async function saveOne(it, i) {
    try {
      const fd = new FormData()
      ;['account_type', 'bank_name', 'account_number', 'account_name', 'order'].forEach(k => fd.append(k, it[k] ?? ''))
      if (qris[i]) fd.append('qris_image', qris[i])
      if (it.id) await api.put(`/my/invitations/${inv.slug}/bank-accounts/${it.id}/`, fd)
      else await api.post(`/my/invitations/${inv.slug}/bank-accounts/`, fd)
      notify('Rekening tersimpan'); reload()
    } catch { notify('Gagal menyimpan') }
  }
  async function delOne(it, i) {
    if (it.id) {
      if (!window.confirm('Hapus rekening ini?')) return
      try { await api.delete(`/my/invitations/${inv.slug}/bank-accounts/${it.id}/`); notify('Dihapus'); reload() } catch { notify('Gagal menghapus') }
    } else setItems(arr => arr.filter((_, j) => j !== i))
  }

  return (
    <div className="ed-card">
      <h2>Amplop digital</h2>
      <p className="ed-card-sub">Rekening bank, e-wallet, atau QRIS untuk tamu yang ingin memberi.</p>
      {items.length === 0 && <p className="ed-empty">Belum ada rekening.</p>}
      {items.map((it, i) => (
        <div className="ed-item" key={it.id || `new-${i}`}>
          <div className="ed-item-head"><strong>{it.bank_name || 'Rekening baru'}</strong>
            <button className="ed-mini ed-btn-danger" onClick={() => delOne(it, i)}>Hapus</button>
          </div>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`gift-${i}-type`}>Jenis</label>
              <select id={`gift-${i}-type`} className="ed-select" value={it.account_type} onChange={e => update(i, 'account_type', e.target.value)}>
                <option value="bank">Bank</option><option value="ewallet">E-Wallet</option><option value="qris">QRIS</option>
              </select>
            </div>
            <div className="ed-field"><label htmlFor={`gift-${i}-name`}>Nama (bank / e-wallet)</label><input id={`gift-${i}-name`} className="ed-input" value={it.bank_name} onChange={e => update(i, 'bank_name', e.target.value)} placeholder="BCA / GoPay / QRIS" /></div>
          </div>
          {it.account_type !== 'qris' && (
            <div className="ed-field"><label htmlFor={`gift-${i}-num`}>Nomor</label><input id={`gift-${i}-num`} className="ed-input" value={it.account_number} onChange={e => update(i, 'account_number', e.target.value)} /></div>
          )}
          <div className="ed-field"><label htmlFor={`gift-${i}-holder`}>Atas nama</label><input id={`gift-${i}-holder`} className="ed-input" value={it.account_name} onChange={e => update(i, 'account_name', e.target.value)} /></div>
          {it.account_type === 'qris' && (
            <div className="ed-field"><label htmlFor={`gift-${i}-qris`}>Gambar QRIS {it.qris_image && <a href={it.qris_image} target="_blank" rel="noopener noreferrer" style={{ color: '#b8924e' }}>(lihat)</a>}</label><input id={`gift-${i}-qris`} className="ed-file" type="file" accept="image/*" onChange={e => setQris(q => ({ ...q, [i]: e.target.files[0] || null }))} /></div>
          )}
          <button className="ed-btn ed-btn-sm" onClick={() => saveOne(it, i)}>Simpan</button>
        </div>
      ))}
      <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={addDraft}>+ Tambah Rekening</button>
    </div>
  )
}

/* ---------------- Tier banner ---------------- */
function TierBanner({ inv }) {
  const tier = inv.tier || 'free'
  if (tier !== 'free') {
    return <div className="ed-tier paid"><strong>Lunas</strong> · undangan tampil tanpa watermark ✓</div>
  }
  return (
    <div className="ed-tier">
      <div><strong>Coba gratis</strong> · isi dan lihat pratinjau sepuasnya. Tamu bisa membuka undangan setelah dibayar (lihat kartu Publikasikan).</div>
    </div>
  )
}

/* ---------------- Completion checklist ---------------- */
function ChecklistCard({ inv }) {
  const c = inv.couple || {}
  const items = [
    { ok: !!(c.bride_name && c.groom_name), label: 'Nama kedua mempelai' },
    { ok: (inv.events || []).some(e => e.is_primary && e.start), label: 'Acara utama & tanggalnya' },
    { ok: (inv.events || []).length > 0 && inv.events.every(e => e.venue_name), label: 'Tempat setiap acara' },
    { ok: !!(c.bride_photo || c.groom_photo), label: 'Foto mempelai' },
    { ok: (inv.photos || []).length > 0, label: 'Foto galeri' },
    { ok: (inv.bank_accounts || []).length > 0 || !!inv.wishlist_url, label: 'Amplop digital / wishlist' },
  ]
  const done = items.filter(i => i.ok).length
  if (done === items.length) return null
  return (
    <div className="ed-card">
      <h2>Kelengkapan Undangan</h2>
      <p className="ed-card-sub">{done}/{items.length} bagian utama sudah terisi. Lengkapi sisanya sebelum aktivasi.</p>
      <ul className="ed-checklist">
        {items.map(i => (
          <li key={i.label} className={i.ok ? 'done' : ''}>{i.ok ? '✓' : '○'} {i.label}</li>
        ))}
      </ul>
    </div>
  )
}

/* ---------------- Publish / activation ---------------- */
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
      <input className="ed-input" aria-label="Kode voucher" value={code} autoFocus placeholder="tempel kode voucher"
        style={{ maxWidth: '220px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
        onChange={e => setCode(e.target.value.toUpperCase())} />
      <button className="ed-btn ed-btn-sm" type="submit" disabled={busy}>{busy ? '…' : 'Pakai'}</button>
      {err && <p className="ed-pub-err">{err}</p>}
    </form>
  )
}

// Plans, add-ons and where to pay, from the admin (Plan, Tambahan, Cara bayar).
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
    <div className="ed-addons" role="group" aria-label="Tambahan">
      {open.map(a => (
        <label key={a.slug} className={`ed-addon ${picked.includes(a.slug) ? 'on' : ''}`}>
          <input type="checkbox" checked={picked.includes(a.slug)} onChange={() => onToggle(a.slug)} />
          <span><b>{a.name}</b> <span className="ed-addon-price">+{formatRp(a.price)}</span>
            {a.description && <small>{a.description}</small>}</span>
        </label>
      ))}
    </div>
  )
}

function PayBox({ total, methods, notify }) {
  // Without payment methods set in the backoffice, the admin sends the account by WhatsApp.
  if (methods.length === 0) {
    return (
      <div className="ed-pay">
        <p className="ed-pay-total">Total <b>{formatRp(total)}</b>. Admin akan mengirim nomor rekening lewat WhatsApp.</p>
      </div>
    )
  }
  return (
    <div className="ed-pay">
      <p className="ed-pay-total">Transfer <b>{formatRp(total)}</b> ke salah satu:</p>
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

function PublishCard({ inv, reload, notify }) {
  const shop = useShop()
  if (inv.is_active) return <AddonCard inv={inv} shop={shop} reload={reload} notify={notify} />
  return <ActivateCard inv={inv} shop={shop} reload={reload} notify={notify} />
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
      <p className="ed-card-sub">Undangan sudah bisa dibagikan ke tamu.</p>
      <a className="ed-btn" style={{ textDecoration: 'none' }} href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer">Lihat Undangan ↗</a>
      {owned.length > 0 && <p className="ed-pub-owned">Tambahan aktif: {namesOf(shop.addons, owned)} ✓</p>}
      {waiting.length > 0 && <p className="ed-pub-wait">Menunggu konfirmasi admin: {namesOf(shop.addons, waiting)}.</p>}
      {shop.addons.some(a => !owned.includes(a.slug)) && (
        <div className="ed-more">
          <strong>Tambahan</strong>
          <AddonPicker addons={shop.addons} picked={picked} owned={owned} onToggle={slug => setPicked(p => toggle(p, slug))} />
          {picked.length > 0 && (
            <>
              <PayBox total={total} methods={shop.methods} notify={notify} />
              <WaButton href={waUrl} onClick={request}>Kirim bukti bayar {formatRp(total)}</WaButton>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function ActivateCard({ inv, shop, reload, notify }) {
  const [code, setCode] = useState('')
  const [activating, setActivating] = useState(false)
  const [err, setErr] = useState('')
  const [planSlug, setPlanSlug] = useState('')
  const [picked, setPicked] = useState(() => inv.requested_addons || [])
  const [voucher, setVoucher] = useState(null)   // { voucher, prices } from VoucherBox
  const onVoucher = useCallback(data => setVoucher(data), [])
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

  // "Saya sudah bayar": the link opens WhatsApp with the proof message; the
  // activation request (plan and add-ons) goes to the backoffice alongside it.
  async function request() {
    try {
      await api.post(`/my/invitations/${inv.slug}/request-activation/`, { plan: plan?.slug, addons: picked })
      notify('Permintaan aktivasi terkirim'); reload()
    } catch { notify('Gagal mengirim permintaan') }
  }
  async function activate() {
    setErr('')
    if (!code.trim()) { setErr('Masukkan kode aktivasi.'); return }
    setActivating(true)
    try { await api.post(`/my/invitations/${inv.slug}/activate/`, { code }); notify('Undangan aktif'); reload() }
    catch (e) { setErr(e.response?.data?.detail || 'Kode tidak valid.') }
    finally { setActivating(false) }
  }

  // Status: draft → requested → code-issued → active. Each state shows its own
  // message and action; the code field waits until there is a code to type
  // (or the couple says they already have one).
  const step = inv.has_activation_code ? 2 : (inv.activation_requested ? 1 : 0)
  const [haveCode, setHaveCode] = useState(false)
  const STEPS = ['Bayar', 'Konfirmasi admin', 'Masukkan kode']
  const codeForm = (
    <div className="ed-pub-row">
      <input className="ed-input ed-code" aria-label="Kode aktivasi" value={code} onChange={e => setCode(e.target.value)} placeholder="mis. A7K2QX"
        onKeyDown={e => { if (e.key === 'Enter') activate() }} />
      <button className="ed-btn" onClick={activate} disabled={activating}>{activating ? 'Memeriksa…' : 'Aktifkan'}</button>
    </div>
  )
  return (
    <div className="ed-card ed-publish">
      <h2>Publikasikan Undangan</h2>
      <p className="ed-card-sub">Undangan masih tahap coba gratis. Bayar sekali untuk membagikannya ke tamu.</p>
      <ol className="ed-stepper">
        {STEPS.map((label, i) => (
          <li key={label} className={`ed-step ${i < step ? 'done' : ''} ${i === step ? 'now' : ''}`} aria-current={i === step ? 'step' : undefined}>
            <span>{i < step ? Icon.check : i + 1}</span> {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="ed-pub-step">
          {plans.length > 1 ? (
            <div className="ed-pub-plans" role="radiogroup" aria-label="Paket">
              {plans.map(p => (
                <button type="button" key={p.slug} role="radio" aria-checked={p.slug === plan?.slug}
                  className={`ed-pub-plan ${p.slug === plan?.slug ? 'on' : ''}`} onClick={() => setPlanSlug(p.slug)}>
                  <b>{p.name}</b>
                  <span>{priceOf(p) !== p.price && <s>{formatRp(p.price)}</s>} {formatRp(priceOf(p))}</span>
                </button>
              ))}
            </div>
          ) : plan && (
            <p className="ed-pub-base"><b>{plan.name}</b> {priceOf(plan) !== plan.price && <s>{formatRp(plan.price)}</s>} {formatRp(priceOf(plan))}
              <small> · sekali bayar, semua fitur, tanpa watermark</small></p>
          )}
          <VoucherBox slug={inv.slug} onChange={onVoucher} />
          {shop.addons.length > 0 && <p className="ed-label ed-addons-title">Tambahan (opsional)</p>}
          <AddonPicker addons={shop.addons} picked={picked} onToggle={slug => setPicked(p => toggle(p, slug))} />
          {plan && <PayBox total={total} methods={shop.methods} notify={notify} />}
          <WaButton href={waUrl} onClick={request}>Kirim bukti bayar {formatRp(total)}</WaButton>
          <p className="ed-hint">WhatsApp terbuka dengan pesan untuk admin. Lampirkan bukti transfer, lalu kirim.</p>
          {haveCode ? <div className="ed-pub-code">{codeForm}</div>
            : <button type="button" className="ed-voucher-toggle" onClick={() => setHaveCode(true)}>Sudah punya kode aktivasi?</button>}
        </div>
      )}

      {step === 1 && (
        <div className="ed-pub-step">
          <p className="ed-pub-wait"><b>Menunggu konfirmasi admin.</b> Kode aktivasi dikirim lewat WhatsApp setelah pembayaran dicek.</p>
          <p className="ed-label">Sudah menerima kode? Masukkan di sini.</p>
          {codeForm}
          <WaButton href={waUrl}>Kirim ulang bukti lewat WhatsApp</WaButton>
        </div>
      )}

      {step === 2 && (
        <div className="ed-pub-step">
          <p className="ed-pub-ready">Admin sudah menerbitkan kode. Cek WhatsApp, lalu masukkan di bawah.</p>
          {codeForm}
        </div>
      )}
      {err && <p className="ed-pub-err" role="alert">{err}</p>}
    </div>
  )
}

/* ---------------- Page ---------------- */
export default function EditorPage() {
  const navigate = useNavigate()
  const { slug } = useParams()
  const [inv, setInv] = useState(null)
  const [status, setStatus] = useState('loading')
  const [toast, setToast] = useState('')
  // Wide screens show the live preview beside the form from the start.
  const [showPreview, setShowPreview] = useState(() => !!window.matchMedia?.('(min-width: 1025px)').matches)
  const [previewKey, setPreviewKey] = useState(0)
  const [dirty, setDirty] = useState(false)

  const notify = useCallback(msg => { setToast(msg); setTimeout(() => setToast(''), 2200) }, [])
  // The sticky header wraps on narrow screens; its real height places the
  // preview and the section anchors below it.
  const rootRef = useRef(null)
  const topRef = useRef(null)
  useEffect(() => {
    const top = topRef.current
    if (!top || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => rootRef.current?.style.setProperty('--ed-top-h', `${top.offsetHeight}px`))
    ro.observe(top)
    return () => ro.disconnect()
  }, [status])

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    function onBeforeUnload(e) { if (dirty) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  function guardNav(e) {
    if (dirty && !window.confirm('Ada perubahan yang belum disimpan. Tetap tinggalkan halaman?')) {
      e.preventDefault()
    }
  }

  const load = useCallback(() => {
    api.get(`/my/invitations/${slug}/`)
      .then(res => { setInv(res.data); setStatus('ok'); setPreviewKey(k => k + 1); setDirty(false) })
      .catch(err => {
        if (err.response?.status === 404) navigate('/my')
        else if (err.response?.status === 401) navigate('/dashboard')
        else setStatus('error')
      })
  }, [navigate, slug])

  useEffect(() => {
    load()
  }, [load, navigate])

  const logout = () => logoutSession(navigate)
  function copyLink() {
    copyText(invitationUrl(inv.slug)).then(() => notify('Link undangan disalin'))
  }

  if (status === 'loading') return <div className="dg ed" style={{ display: 'grid', placeItems: 'center' }}><p style={{ color: '#8a7f74', padding: '4rem' }}>Memuat editor…</p></div>
  if (status === 'error') return <div className="dg ed" style={{ display: 'grid', placeItems: 'center' }}><p style={{ color: '#8a7f74', padding: '4rem' }}>Gagal memuat. Coba muat ulang.</p></div>

  return (
    <div className="dg ed" ref={rootRef}>
      <header className="ed-top" ref={topRef}>
      <EditorHeader
        inv={inv}
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview(v => !v)}
        onCopyLink={copyLink}
        onPublish={() => document.getElementById('sec-publikasi')?.scrollIntoView({ behavior: 'smooth' })}
        guardNav={guardNav}
        onLogout={e => { guardNav(e); if (!e.defaultPrevented) logout() }}
      />

      <nav className="ed-nav">
        <a href="#sec-tema">Tema</a>
        <a href="#sec-mempelai">Mempelai</a>
        <a href="#sec-acara">Acara</a>
        <a href="#sec-teks">Teks &amp; ayat</a>
        <a href="#sec-kisah">Kisah</a>
        <a href="#sec-galeri">Galeri</a>
        <a href="#sec-amplop">Amplop &amp; kado</a>
      </nav>
      </header>

      <div className={`ed-main ${showPreview ? 'with-preview' : ''}`} onChange={() => setDirty(true)}>
      <div className="ed-body">
        <div className="ed-anchor" id="sec-publikasi"><PublishCard inv={inv} reload={load} notify={notify} /></div>
        <TierBanner inv={inv} />
        <ChecklistCard inv={inv} />
        <section className="ed-anchor" id="sec-tema"><ThemeSection inv={inv} reload={load} notify={notify} /></section>
        <section className="ed-anchor" id="sec-mempelai"><CoupleSection inv={inv} reload={load} notify={notify} /></section>
        <section className="ed-anchor" id="sec-acara">
          <EventsSection inv={inv} reload={load} notify={notify} />
          <GuestInfoCard inv={inv} reload={load} notify={notify} />
        </section>
        <section className="ed-anchor" id="sec-teks"><TextSection inv={inv} reload={load} notify={notify} /></section>
        <section className="ed-anchor" id="sec-kisah"><StoriesSection inv={inv} reload={load} notify={notify} /></section>
        <section className="ed-anchor" id="sec-galeri"><GallerySection inv={inv} reload={load} notify={notify} /></section>
        <section className="ed-anchor" id="sec-amplop">
          <GiftsSection inv={inv} reload={load} notify={notify} />
          <GiftExtrasCard inv={inv} reload={load} notify={notify} />
        </section>
      </div>

      {showPreview && (
        <div className="ed-preview">
          <div className="ed-preview-head">
            <span>Pratinjau</span>
            <a className="ed-icon-btn" href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer" aria-label="Buka di tab baru" title="Buka di tab baru">{Icon.external}</a>
            <button type="button" className="ed-icon-btn ed-preview-close" onClick={() => setShowPreview(false)} aria-label="Tutup pratinjau" title="Tutup pratinjau">{Icon.close}</button>
          </div>
          <iframe key={previewKey} title="Pratinjau undangan" src={`/${inv.slug}?preview=1`} />
        </div>
      )}
      </div>

      {toast && <div className="ed-toast">{toast}</div>}
    </div>
  )
}
