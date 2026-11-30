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
import '../brand/brand.css'
import './Editor.css'
import { copyText } from '../utils/clipboard.js'
import { Icon } from '../brand/icons.jsx'
import EditorHeader from './editor/Header.jsx'
import PublishCard, { StatusStrip } from './editor/PublishCard.jsx'
import { StepTabs, StepRail, useActiveSection } from './editor/StepNav.jsx'
import { checksFor, SECTIONS, goTo } from './editor/progress.js'
import { PhotoDrop, PhotosDrop, AudioPick } from './editor/media.jsx'
import { Item, useOpenItems, whenLabel, dateLabel } from './editor/Item.jsx'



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
      <PhotoDrop id="set-hero" label="Foto hero" shape="wide" current={inv.hero_photo} pending={heroPhoto} onFile={setHeroPhoto}
        hint="Tampil penuh di awal undangan, setelah sampul dibuka." />
      {presets.length > 0 && (
        <div className="ed-field">
          <label htmlFor="set-preset">Musik latar</label>
          <select id="set-preset" className="ed-select" value={presetId} onChange={e => pickPreset(e.target.value)}>
            <option value="">Tidak ada / pakai file unggahan</option>
            {presets.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
      )}
      <AudioPick id="set-music" label={presets.length > 0 ? 'Atau unggah musik sendiri' : 'Musik latar'} current={inv.music_file} pending={music} onFile={setMusic} />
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

function PersonFields({ person, label, f, set, photo, pendingPhoto, onPhoto }) {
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
      <PhotoDrop id={id('photo')} label={`Foto ${label}`} shape="round" current={photo} pending={pendingPhoto} onFile={onPhoto} />
    </div>
  )
}

function CoupleSection({ inv, reload, notify }) {
  const c = inv.couple || {}
  const [f, setF] = useState(() => Object.fromEntries(['bride', 'groom'].flatMap(person =>
    PERSON_KEYS.map(k => [`${person}_${k}`, c[`${person}_${k}`] ?? (k.endsWith('deceased') ? false : '')]))))
  const [photos, setPhotos] = useState({ bride_photo: null, groom_photo: null })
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
      setPhotos({ bride_photo: null, groom_photo: null })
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
        <PersonFields person="bride" label="mempelai wanita" f={f} set={set} photo={c.bride_photo} pendingPhoto={photos.bride_photo} onPhoto={file => setCropping({ field: 'bride_photo', file })} />
        <PersonFields person="groom" label="mempelai pria" f={f} set={set} photo={c.groom_photo} pendingPhoto={photos.groom_photo} onPhoto={file => setCropping({ field: 'groom_photo', file })} />
      </div>
      <div className="ed-save-row"><button className="ed-btn" onClick={save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Mempelai'}</button></div>

      {cropping && (
        <ImageCropper
          file={cropping.file}
          onCancel={() => setCropping(null)}
          onDone={cropped => {
            setPhotos(p => ({ ...p, [cropping.field]: cropped }))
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
  const items_ = useOpenItems()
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
        <Item key={it.id || `new-${i}`} open={items_.isOpen(it.id || `new-${i}`, !it.id)} onToggle={() => items_.toggle(it.id || `new-${i}`, !it.id)}
          title={<>{it.title || t(`events.type.${it.event_type}`)}{it.is_primary && <span className="ed-pill">Acara utama</span>}</>}
          summary={[whenLabel(it.startLocal, TZ_LABEL[it.timezone]), it.venue_name, it.restricted && it.groups.length > 0 && `Grup: ${it.groups.join(', ')}`].filter(Boolean).join(' · ') || 'Belum diisi'}
          controls={<>
              <div className="ed-reorder">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naik">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Turun">↓</button>
              </div>
              <button className="ed-mini ed-btn-danger" onClick={() => delOne(it, i)}>Hapus</button>
            </>}>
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
          <button className="ed-btn ed-btn-sm" onClick={() => saveOne(it, i)}>Simpan acara</button>
        </Item>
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
  const items_ = useOpenItems()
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
        <Item key={it.id || `new-${i}`} open={items_.isOpen(it.id || `new-${i}`, !it.id)} onToggle={() => items_.toggle(it.id || `new-${i}`, !it.id)}
          title={it.title || 'Kisah baru'} summary={[dateLabel(it.date), it.description && `${it.description.slice(0, 60)}${it.description.length > 60 ? '…' : ''}`].filter(Boolean).join(' · ')}
          controls={<>
              <div className="ed-reorder">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naik">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Turun">↓</button>
              </div>
              <button className="ed-mini ed-btn-danger" onClick={() => delOne(it, i)}>Hapus</button>
            </>}>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`sty-${i}-title`}>Judul</label><input id={`sty-${i}-title`} className="ed-input" value={it.title} onChange={e => update(i, 'title', e.target.value)} /></div>
            <div className="ed-field"><label htmlFor={`sty-${i}-date`}>Tanggal (opsional)</label><input id={`sty-${i}-date`} className="ed-input" type="date" value={it.date || ''} onChange={e => update(i, 'date', e.target.value)} /></div>
          </div>
          <div className="ed-field"><label htmlFor={`sty-${i}-desc`}>Cerita</label><textarea id={`sty-${i}-desc`} className="ed-textarea" value={it.description} onChange={e => update(i, 'description', e.target.value)} /></div>
          <button className="ed-btn ed-btn-sm" onClick={() => saveOne(it)}>Simpan kisah</button>
        </Item>
      ))}
      <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={addDraft}>+ Tambah Kisah</button>
    </div>
  )
}

/* ---------------- Gallery ---------------- */
function GallerySection({ inv, reload, notify }) {
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')

  // Several photos at once, one after another so a slow phone isn't swamped.
  async function upload(files) {
    setBusy(true)
    let done = 0
    try {
      for (const file of files) {
        setProgress(files.length > 1 ? `Mengunggah ${done + 1} dari ${files.length}…` : 'Mengunggah…')
        const fd = new FormData()
        fd.append('image', await compressImage(file)); fd.append('caption', ''); fd.append('order', inv.photos.length + done)
        await api.post(`/my/invitations/${inv.slug}/photos/`, fd)
        done++
      }
      notify(done > 1 ? `${done} foto diunggah` : 'Foto diunggah')
    } catch { notify(done ? `${done} foto diunggah, sisanya gagal` : 'Gagal mengunggah') }
    finally { setBusy(false); setProgress(''); reload() }
  }
  async function del(id) {
    if (!window.confirm('Hapus foto ini?')) return
    try { await api.delete(`/my/invitations/${inv.slug}/photos/${id}/`); notify('Foto dihapus'); reload() } catch { notify('Gagal menghapus') }
  }
  async function saveCaption(p, caption) {
    if (caption === (p.caption || '')) return
    try { await api.patch(`/my/invitations/${inv.slug}/photos/${p.id}/`, { caption }); notify('Keterangan tersimpan'); reload() }
    catch { notify('Gagal menyimpan keterangan') }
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
      <p className="ed-card-sub">Foto prewedding dan momen kalian. {inv.photos.length > 0 && `${inv.photos.length} foto.`}</p>
      {inv.photos.length > 0 && (
        <div className="ed-gallery-grid">
          {inv.photos.map((p, idx) => (
            <figure className="ed-gallery-cell" key={p.id}>
              <div className="ed-gallery-img">
                <img src={p.image} alt={p.caption || `Foto ${idx + 1}`} loading="lazy" />
                <button className="ed-gallery-del" onClick={() => del(p.id)} aria-label={`Hapus foto ${idx + 1}`}>{Icon.close}</button>
                <div className="ed-gallery-move">
                  <button onClick={() => move(idx, -1)} disabled={idx === 0} aria-label={`Geser foto ${idx + 1} ke kiri`}>‹</button>
                  <button onClick={() => move(idx, 1)} disabled={idx === inv.photos.length - 1} aria-label={`Geser foto ${idx + 1} ke kanan`}>›</button>
                </div>
              </div>
              <input className="ed-gallery-caption" defaultValue={p.caption || ''} placeholder="Keterangan" aria-label={`Keterangan foto ${idx + 1}`}
                onBlur={e => saveCaption(p, e.target.value.trim())} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
            </figure>
          ))}
        </div>
      )}
      <PhotosDrop id="gal-file" busy={busy} progress={progress} onFiles={upload} />
    </div>
  )
}

/* ---------------- Gifts ---------------- */
function GiftsSection({ inv, reload, notify }) {
  const [items, setItems] = useState(inv.bank_accounts)
  const items_ = useOpenItems()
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
      setQris(q => ({ ...q, [i]: null }))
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
        <Item key={it.id || `new-${i}`} open={items_.isOpen(it.id || `new-${i}`, !it.id)} onToggle={() => items_.toggle(it.id || `new-${i}`, !it.id)}
          title={it.bank_name || 'Rekening baru'} summary={[it.account_type === 'qris' ? 'QRIS' : it.account_number, it.account_name && `a.n. ${it.account_name}`].filter(Boolean).join(' · ')}
          controls={<button className="ed-mini ed-btn-danger" onClick={() => delOne(it, i)}>Hapus</button>}>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`gift-${i}-type`}>Jenis</label>
              <select id={`gift-${i}-type`} className="ed-select" value={it.account_type} onChange={e => update(i, 'account_type', e.target.value)}>
                <option value="bank">Bank</option><option value="ewallet">E-Wallet</option><option value="qris">QRIS</option>
              </select>
            </div>
            <div className="ed-field"><label htmlFor={`gift-${i}-name`}>Nama (bank / e-wallet)</label><input id={`gift-${i}-name`} className="ed-input" value={it.bank_name} onChange={e => update(i, 'bank_name', e.target.value)} placeholder="BCA / GoPay / QRIS" /></div>
          </div>
          {it.account_type !== 'qris' && (
            <div className="ed-field"><label htmlFor={`gift-${i}-num`}>Nomor</label><input id={`gift-${i}-num`} className="ed-input" inputMode="numeric" value={it.account_number} onChange={e => update(i, 'account_number', e.target.value)} /></div>
          )}
          <div className="ed-field"><label htmlFor={`gift-${i}-holder`}>Atas nama</label><input id={`gift-${i}-holder`} className="ed-input" value={it.account_name} onChange={e => update(i, 'account_name', e.target.value)} /></div>
          {it.account_type === 'qris' && (
            <PhotoDrop id={`gift-${i}-qris`} label="Gambar QRIS" current={it.qris_image} pending={qris[i]} onFile={f => setQris(q => ({ ...q, [i]: f }))} />
          )}
          <button className="ed-btn ed-btn-sm" onClick={() => saveOne(it, i)}>Simpan rekening</button>
        </Item>
      ))}
      <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={addDraft}>+ Tambah Rekening</button>
    </div>
  )
}

/* ---------------- Phone bottom bar ---------------- */
// Thumb-reach actions on phones: switch between editing and the preview, and
// go on to the next step. On the last step it publishes (or opens the live page).
function BottomBar({ inv, active, showPreview, setShowPreview }) {
  const idx = SECTIONS.findIndex(s => s.id === active)
  const next = SECTIONS[idx + 1]
  return (
    <div className="ed-bottom">
      <div className="ed-seg" role="group" aria-label="Tampilan">
        <button type="button" aria-pressed={!showPreview} onClick={() => setShowPreview(false)}>Edit</button>
        <button type="button" aria-pressed={showPreview} onClick={() => setShowPreview(true)}>Pratinjau</button>
      </div>
      {!showPreview && (next
        ? <button type="button" className="ed-btn ed-btn-sm" onClick={() => goTo(`sec-${next.id}`)}>{next.id === 'publikasi' ? 'Publikasikan' : `Lanjut: ${next.label}`}{Icon.arrow}</button>
        : inv.is_active
          ? <a className="ed-btn ed-btn-sm" href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer">Lihat undangan{Icon.external}</a>
          : null)}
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

  const active = useActiveSection(status === 'ok')
  const logout = () => logoutSession(navigate)
  function copyLink() {
    copyText(invitationUrl(inv.slug)).then(() => notify('Link undangan disalin'))
  }

  const checks = inv ? checksFor(inv) : []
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

      <StepTabs inv={inv} checks={checks} active={active} />
      </header>

      <div className={`ed-main ${showPreview ? 'with-preview' : ''}`} onChange={() => setDirty(true)}>
      <StepRail inv={inv} checks={checks} active={active} />
      <div className="ed-body">
        <StatusStrip inv={inv} checks={checks} />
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
        <section className="ed-anchor" id="sec-publikasi"><PublishCard inv={inv} checks={checks} reload={load} notify={notify} /></section>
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

      <BottomBar inv={inv} active={active} showPreview={showPreview} setShowPreview={setShowPreview} />
      {toast && <div className="ed-toast" role="status">{toast}</div>}
    </div>
  )
}
