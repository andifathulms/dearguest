import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import api from '../api/client.js'
import { logout as logoutSession } from '../api/session.js'
import { invitationUrl } from '../utils/publicUrl.js'
import { getTheme } from '../themes/registry.js'
import { makeT, variantOptions, variantMeta } from '../copy/copy.js'
import { EVENT_TIMEZONES, TZ_LABEL, fromLocalInput, toLocalInputValue } from '../utils/dates.js'
import Segmented from '../brand/Segmented.jsx'
import { PageSkeleton } from '../brand/Skeleton.jsx'
import { readMapsInput, previewMapUrls } from '../utils/maps.js'
import { seesEvent } from '../utils/events.js'
import { parseStream } from '../utils/livestream.js'
import scriptureData from '../copy/scripture.json'

// Packs that offer photo filters declare them in their theme.json (tiny files,
// bundled eagerly so the editor can decide without loading a pack).
const PACK_MANIFESTS = Object.fromEntries(
  Object.entries(import.meta.glob('../themes/packs/*/theme.json', { eager: true, import: 'default' }))
    .map(([path, manifest]) => [path.split('/').at(-2), manifest]),
)
const FILTER_LABELS = { none: 'Asli', 'soft-warm': 'Hangat lembut', bw: 'Hitam putih' }
const manifestFor = themeId => {
  const entry = getTheme(themeId)
  return entry?.kind === 'pack' ? PACK_MANIFESTS[entry.pack.dir] : null
}
// Tampilan mempelai (portrait_style, _system/figures.js): offered once a theme has painted figures.
const PORTRAIT_LABELS = {
  auto: 'Otomatis: ilustrasi tema sampai kalian mengunggah foto',
  photo: 'Foto kami',
  figure: 'Ilustrasi pengantin',
  figure_hijab: 'Ilustrasi pengantin (berhijab)',
}
const photoFiltersFor = themeId => {
  const entry = getTheme(themeId)
  return entry?.kind === 'pack' ? PACK_MANIFESTS[entry.pack.dir]?.photoFilters || [] : []
}
import { figureSet, figureSets, hasCouplePhotos } from '../themes/packs/_system/figures.js'
import ImageCropper from '../components/ui/ImageCropper.jsx'
import { compressImage } from '../utils/compressImage.js'
import '../brand/brand.css'
import './Editor.css'
import { copyText } from '../utils/clipboard.js'
import { Icon } from '../brand/icons.jsx'
import EditorHeader, { EdIcon } from './editor/Header.jsx'
import ThemePicker from './editor/ThemePicker.jsx'
import FontPicker from './editor/FontPicker.jsx'
import { orderedNames } from '../utils/coupleOrder.js'
import PublishCard, { StatusStrip } from './editor/PublishCard.jsx'
import { StepTabs, StepRail, useStep } from './editor/StepNav.jsx'
import { checksFor, SECTIONS, goTo, firstOpenStep } from './editor/progress.js'
import { EditorProvider, useEditor, useEditorState, useAutosaveForm, useMergedInvitation, SaveStatus, errorText, useListAutosave, withKeys, RowState } from './editor/autosave.jsx'
import { DRAFT, FOCUS, GUEST, READY, postToPreview } from '../utils/previewChannel.js'
import { PhotoDrop, PhotosDrop, AudioPick } from './editor/media.jsx'
import { Item, useOpenItems, whenLabel, dateLabel } from './editor/Item.jsx'



/* ---------------- Invitation fields ---------------- */
// Each card autosaves a few invitation fields (the PATCH is partial) and
// merges the server's answer for just those fields.
const NULL_WHEN_EMPTY = new Set(['wedding_date'])
// Ukuran teks (Invitation.text_scale, percent of the theme's size); the server accepts these only.
const TEXT_SCALES = [[88, 'Lebih kecil'], [94, 'Kecil'], [100, 'Normal'], [106, 'Besar'], [112, 'Lebih besar']]

function useInvFields(inv, key, keys, patchInv) {
  const initial = Object.fromEntries(keys.map(([k, fallback]) => [k, inv[k] ?? fallback]))
  return useAutosaveForm(key, initial, {
    save: changed => api.patch(`/my/invitations/${inv.slug}/`,
      Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, NULL_WHEN_EMPTY.has(k) && v === '' ? null : v])))
      .then(r => r.data),
    onSaved: (data, changed) => patchInv(Object.fromEntries(Object.keys(changed).map(k => [k, data[k]]))),
  })
}

/* Tema & tampilan: theme, photo filter, hero photo, music. */
function ThemeSection({ inv, patchInv, notify }) {
  const { f, set } = useInvFields(inv, 'tema', [['theme', ''], ['photo_filter', 'none'], ['portrait_style', 'auto'], ['font_choice', ''], ['text_scale', 100]], patchInv)
  const figureChoices = figureSets(manifestFor(f.theme))
  const coupleNames = orderedNames(inv.couple).filter(Boolean).join(' & ')
  const { track } = useEditor()
  const [uploading, setUploading] = useState({})   // field → File, while it uploads
  const [presets, setPresets] = useState([])
  const [presetId, setPresetId] = useState(inv.music_preset || '')

  useEffect(() => { api.get('/music-presets/').then(res => setPresets(res.data)).catch(() => {}) }, [])

  async function pickPreset(id) {
    setPresetId(id)
    try {
      await track(api.post(`/my/invitations/${inv.slug}/music-preset/`, { preset_id: id || null }))
      patchInv({ music_preset: id ? Number(id) : null })
      notify(id ? 'Musik dipilih' : 'Musik preset dilepas')
    } catch { notify('Gagal memilih musik') }
  }
  // Photos and music upload as soon as they're picked.
  async function upload(field, file) {
    setUploading(u => ({ ...u, [field]: file }))
    try {
      const fd = new FormData()
      fd.append(field, field === 'hero_photo' ? await compressImage(file, 1800, 0.82) : file)
      const { data } = await track(api.patch(`/my/invitations/${inv.slug}/`, fd))
      patchInv({ hero_photo: data.hero_photo, hero_photo_meta: data.hero_photo_meta, music_file: data.music_file, music_preset: data.music_preset })
      if (field === 'music_file') setPresetId('')
      notify(field === 'hero_photo' ? 'Foto hero tersimpan' : 'Musik tersimpan')
    } catch (e) { notify(errorText(e)) } finally { setUploading(u => ({ ...u, [field]: null })) }
  }

  return (
    <div className="ed-card">
      <h2>Tema &amp; tampilan</h2>
      <p className="ed-card-sub">Tema lukisan, filter foto, foto sampul, dan musik latar.</p>
      <ThemePicker value={f.theme} original={inv.theme} onChange={id => set('theme', id)} />
      <FontPicker value={f.font_choice} onChange={id => set('font_choice', id)} names={coupleNames} />
      <div className="ed-field">
        <label htmlFor="set-text-scale">Ukuran teks</label>
        <select id="set-text-scale" className="ed-select" value={f.text_scale || 100} onChange={e => set('text_scale', Number(e.target.value))}>
          {TEXT_SCALES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
      </div>
      {figureChoices.length > 0 && (
        <div className="ed-field">
          <label htmlFor="set-portrait">Tampilan mempelai</label>
          <select id="set-portrait" className="ed-select" value={f.portrait_style || 'auto'} onChange={e => set('portrait_style', e.target.value)}>
            {['auto', 'photo', ...figureChoices].map(v => <option key={v} value={v}>{PORTRAIT_LABELS[v]}</option>)}
          </select>
          <p className="ed-hint">Ilustrasi pengantin dari tema ini tampil di hero dan profil, menggantikan foto.</p>
        </div>
      )}
      {photoFiltersFor(f.theme).length > 0 && (
        <div className="ed-field">
          <label htmlFor="set-filter">Filter foto</label>
          <select id="set-filter" className="ed-select" value={f.photo_filter} onChange={e => set('photo_filter', e.target.value)}>
            {photoFiltersFor(f.theme).map(v => <option key={v} value={v}>{FILTER_LABELS[v] || v}</option>)}
          </select>
          <p className="ed-hint">Berlaku untuk semua foto di undangan.</p>
        </div>
      )}
      <PhotoDrop id="set-hero" label="Foto hero" shape="wide" crop="portrait" current={inv.hero_photo} pending={uploading.hero_photo} pendingNote="Mengunggah…" onFile={file => upload('hero_photo', file)}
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
      <AudioPick id="set-music" label={presets.length > 0 ? 'Atau unggah musik sendiri' : 'Musik latar'} current={inv.music_file} pending={uploading.music_file} pendingNote="Mengunggah…" onFile={file => upload('music_file', file)} />
    </div>
  )
}

/* A text the variant writes for the couple: shown as the default until they
   choose to change it, so the default never looks like something they typed. */
function DefaultText({ id, label, value, fallback, onChange }) {
  const [editing, setEditing] = useState(false)
  const ref = useRef(null)
  useEffect(() => { if (editing) ref.current?.focus() }, [editing])
  if (!value && !editing) {
    return (
      <div className="ed-field">
        <span className="ed-label" id={`${id}-label`}>{label}</span>
        <figure className="ed-default" aria-labelledby={`${id}-label`}>
          <figcaption>Teks bawaan</figcaption>
          <blockquote>{fallback}</blockquote>
          <button type="button" className="ed-link" onClick={() => { onChange(fallback); setEditing(true) }}>{EdIcon.pencil}Ubah teks</button>
        </figure>
      </div>
    )
  }
  function reset() {
    if (value !== fallback && !window.confirm('Kembalikan ke teks bawaan? Teks kalian akan dihapus.')) return
    onChange(''); setEditing(false)
  }
  return (
    <div className="ed-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} ref={ref} className="ed-textarea" value={value} onChange={e => onChange(e.target.value)} />
      <button type="button" className="ed-voucher-toggle ed-reset" onClick={reset}>Kembali ke teks bawaan</button>
    </div>
  )
}

/* Teks & ayat: language style, opening and closing texts, the verse. */
function TextSection({ inv, patchInv }) {
  const { f, set } = useInvFields(inv, 'teks', [
    ['copy_variant', 'umum'], ['opening_text', ''], ['closing_text', ''],
    ['scripture_mode', 'default'], ['scripture_ref', ''], ['scripture_text', ''],
  ], patchInv)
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
      <DefaultText id="set-opening" label="Teks pembuka" value={f.opening_text} fallback={tv('greeting.default')} onChange={v => set('opening_text', v)} />
      <DefaultText id="set-closing" label="Teks penutup" value={f.closing_text} fallback={tv('closing.default')} onChange={v => set('closing_text', v)} />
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
    </div>
  )
}

/* Info untuk tamu (under Acara): the date, dress code and live stream. */
function GuestInfoCard({ inv, patchInv }) {
  const { f, set } = useInvFields(inv, 'info', [['wedding_date', ''], ['dress_code', ''], ['livestream_url', ''], ['default_max_pax', 2]], patchInv)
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
        <label htmlFor="set-max-pax">Jumlah tamu per undangan</label>
        <select id="set-max-pax" className="ed-select" value={f.default_max_pax} onChange={e => set('default_max_pax', Number(e.target.value))}>
          {Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>Maksimal {i + 1} orang</option>)}
        </select>
        <p className="ed-hint">Batas di formulir RSVP. Tamu di daftar kalian bisa diberi batas sendiri.</p>
      </div>
      <div className="ed-field">
        <label htmlFor="set-live">Siaran langsung (opsional)</label>
        <input id="set-live" className="ed-input" type="url" inputMode="url" value={f.livestream_url} onChange={e => set('livestream_url', e.target.value)} placeholder="https://youtube.com/live/… atau link Instagram, Zoom, TikTok" />
        <p className="ed-hint">{streamHint(f.livestream_url)}</p>
      </div>
    </div>
  )
}

// What a guest gets for the pasted stream link (utils/livestream.js).
function streamHint(url) {
  if (!url?.trim()) return 'Untuk tamu yang tidak bisa hadir. Bagian "Siaran Langsung" tampil tepat setelah jadwal acara, lengkap dengan jam mulainya.'
  const s = parseStream(url)
  if (!s) return 'Link belum terbaca. Salin link lengkapnya, diawali https://'
  if (s.youtubeId) return 'Terbaca: YouTube. Tamu bisa memutar siarannya langsung di undangan.'
  if (s.platform) return `Terbaca: ${s.platform}. Tamu membukanya di ${s.platform}.`
  return 'Tamu membuka link ini di tab baru.'
}

/* Kado (under Amplop): wishlist, the address for gifts, gift confirmations. */
function GiftExtrasCard({ inv, patchInv }) {
  const { f, set } = useInvFields(inv, 'kado', [
    ['wishlist_url', ''], ['gift_recipient', ''], ['gift_address', ''], ['gift_phone', ''], ['gift_confirm', true],
  ], patchInv)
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
    </div>
  )
}

/* ---------------- Couple ---------------- */
const PERSON_KEYS = ['name', 'full_name', 'parents', 'bio', 'child_order', 'father', 'father_deceased', 'mother', 'mother_deceased', 'instagram']

function PersonFields({ person, label, f, set, photo, pendingPhoto, onPhoto }) {
  const id = k => `cpl-${person}-${k}`
  const v = k => f[`${person}_${k}`]
  const on = k => e => set(`${person}_${k}`, e.target.type === 'checkbox' ? e.target.checked : e.target.value)
  return (
    <div>
      <div className="ed-field"><label htmlFor={id('name')}>Nama panggilan {label}</label><input id={id('name')} className="ed-input" value={v('name')} onChange={on('name')} placeholder={person === 'bride' ? 'mis. Dewanti' : 'mis. Refka'} />
        <p className="ed-hint">Di sampul, hero, dan inisial.</p>
      </div>
      <div className="ed-field"><label htmlFor={id('full')}>Nama lengkap (opsional)</label><input id={id('full')} className="ed-input" value={v('full_name')} onChange={on('full_name')} placeholder="beserta gelar, jika ada" />
        <p className="ed-hint">Di bawah foto. Kosongkan untuk memakai nama panggilan.</p>
      </div>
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
      <PhotoDrop id={id('photo')} label={`Foto ${label}`} shape="round" current={photo} pending={pendingPhoto} pendingNote="Mengunggah…" onFile={onPhoto} />
    </div>
  )
}

function CoupleSection({ inv, patchInv, notify }) {
  const c = inv.couple || {}
  const { track } = useEditor()
  const { f, set } = useAutosaveForm('couple', Object.fromEntries([['groom_first', Boolean(c.groom_first)], ...['bride', 'groom'].flatMap(person =>
    PERSON_KEYS.map(k => [`${person}_${k}`, c[`${person}_${k}`] ?? (k.endsWith('deceased') ? false : '')]))]), {
    save: changed => api.put(`/my/invitations/${inv.slug}/couple/`, changed).then(r => r.data),
    onSaved: data => patchInv(prev => ({ couple: { ...(prev.couple || {}), ...data } })),
  })
  const [photos, setPhotos] = useState({ bride_photo: null, groom_photo: null })   // uploading
  const [cropping, setCropping] = useState(null)

  // A cropped portrait uploads straight away.
  async function uploadPhoto(field, file) {
    setPhotos(p => ({ ...p, [field]: file }))
    try {
      const fd = new FormData()
      fd.append(field, file)
      const { data } = await track(api.put(`/my/invitations/${inv.slug}/couple/`, fd))
      patchInv(prev => ({ couple: { ...(prev.couple || {}), [field]: data[field] } }))
      notify('Foto tersimpan')
    } catch (e) { notify(errorText(e)) } finally { setPhotos(p => ({ ...p, [field]: null })) }
  }

  return (
    <div className="ed-card">
      <h2>Mempelai</h2>
      <p className="ed-card-sub">Nama, orang tua, bio, dan foto kedua mempelai.</p>
      <div className="ed-field">
        <label className="ed-check" htmlFor="cpl-groom-first">
          <input id="cpl-groom-first" type="checkbox" checked={f.groom_first} onChange={e => set('groom_first', e.target.checked)} />
          Mempelai pria disebut lebih dulu
        </label>
        <p className="ed-hint">Nama dan foto pria tampil pertama di sampul, hero, dan profil. Biasanya wanita lebih dulu.</p>
      </div>
      <div className="ed-row2">
        <PersonFields person="bride" label="mempelai wanita" f={f} set={set} photo={c.bride_photo} pendingPhoto={photos.bride_photo} onPhoto={file => setCropping({ field: 'bride_photo', file })} />
        <PersonFields person="groom" label="mempelai pria" f={f} set={set} photo={c.groom_photo} pendingPhoto={photos.groom_photo} onPhoto={file => setCropping({ field: 'groom_photo', file })} />
      </div>

      {cropping && (
        <ImageCropper
          file={cropping.file}
          onCancel={() => setCropping(null)}
          onDone={cropped => {
            uploadPhoto(cropping.field, cropped)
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
  groups: e.groups || [], restricted: !!e.invited_only || (e.groups || []).length > 0,
})

// What makes an event row changed, and what it needs before it can save.
const eventFields = it => ({ ...Object.fromEntries(EVENT_FIELDS.map(k => [k, it[k] ?? ''])), groups: it.restricted ? it.groups : [], restricted: Boolean(it.restricted) })
const eventMissing = it => [!it.startLocal && 'Mulai', !it.venue_name?.trim() && 'Nama tempat', !it.address?.trim() && 'Alamat'].filter(Boolean)
const upsertById = (list, row) => (list.some(x => x.id === row.id) ? list.map(x => (x.id === row.id ? row : x)) : [...list, row])

// The events as the preview should show them while they're being edited:
// a saved, untouched event as the server sent it, an edited or new one built
// here (its map links by utils/maps.js). New events need a start time first.
const EVENT_FIELDS = ['event_type', 'title', 'startLocal', 'endLocal', 'timezone', 'venue_name', 'address', 'maps_link', 'dress_code', 'is_primary']
function previewEvents(items, saved) {
  return items.flatMap((it, i) => {
    const orig = it.id && saved.find(e => e.id === it.id)
    if (orig) {
      const before = toDraft(orig)
      if (EVENT_FIELDS.every(k => (before[k] ?? '') === (it[k] ?? ''))) return [{ ...orig, order: i }]
    }
    if (!it.startLocal) return orig ? [{ ...orig, order: i }] : []
    return [{
      ...(orig || {}), id: it.id || `new-${i}`, event_type: it.event_type, title: it.title, timezone: it.timezone,
      start: fromLocalInput(it.startLocal, it.timezone), end: it.endLocal ? fromLocalInput(it.endLocal, it.timezone) : null,
      venue_name: it.venue_name, address: it.address, dress_code: it.dress_code, is_primary: Boolean(it.is_primary),
      order: i, invited_only: Boolean(it.restricted), groups: it.restricted ? it.groups : [], ...previewMapUrls(it),
    }]
  })
}

// Under the maps field: what was understood from the paste, before saving.
function MapsHint({ value }) {
  if (!value?.trim()) return <p className="ed-hint">Di Google Maps: buka tempatnya → Bagikan → Salin link, lalu tempel di sini.</p>
  const read = readMapsInput(value)
  if (read.error) return <p className="ed-hint ed-warn">{read.error}</p>
  return <p className="ed-hint">{read.coords ? 'Titik lokasi terbaca. Peta menunjuk titik ini.' : 'Link Google Maps terbaca. Titiknya dicari saat disimpan.'}</p>
}

// "Siapa yang diundang ke acara ini": everyone (also the general link), or
// only invited guests: whole groups ticked here, and guests picked one by one
// in Tamu & RSVP. The count below follows the same rule as the invitation.
function EventAudience({ it, i, update, knownGroups, guests, slug }) {
  const [draft, setDraft] = useState('')
  const options = [...new Set([...knownGroups, ...it.groups])]
  const toggle = name => update(i, 'groups', it.groups.includes(name) ? it.groups.filter(g => g !== name) : [...it.groups, name])
  function addTyped() {
    const name = draft.trim().split(/\s+/).join(' ')
    if (name && !it.groups.some(g => g.toLowerCase() === name.toLowerCase())) update(i, 'groups', [...it.groups, name])
    setDraft('')
  }
  const probe = { id: it.id ?? -1, invited_only: it.restricted, groups: it.restricted ? it.groups : [] }
  const invited = guests ? guests.filter(g => !g.is_walk_in && seesEvent(probe, g)) : []
  const picked = invited.filter(g => Array.isArray(g.event_ids)).length
  return (
    <div className="ed-field">
      <label>Siapa yang diundang ke acara ini</label>
      <div className="ed-aud">
        <label className="ed-check ed-aud-opt"><input type="radio" name={`evt-${i}-aud`} checked={!it.restricted} onChange={() => update(i, 'restricted', false)} />
          <span>Semua tamu<small>Tampil di semua link tamu dan di link umum.</small></span></label>
        <label className="ed-check ed-aud-opt"><input type="radio" name={`evt-${i}-aud`} checked={it.restricted} onChange={() => update(i, 'restricted', true)} />
          <span>Hanya tamu yang diundang<small>Tidak tampil di link umum. Undang per grup di sini, atau per tamu di Tamu &amp; RSVP.</small></span></label>
      </div>
      {it.restricted && (
        <div className="ed-aud-groups">
          <p className="ed-hint">Undang satu grup sekaligus (opsional):</p>
          {options.map(name => (
            <label key={name} className="ed-check ed-aud-chip">
              <input type="checkbox" checked={it.groups.includes(name)} onChange={() => toggle(name)} /> {name}
            </label>
          ))}
          <input className="ed-input ed-aud-new" value={draft} onChange={e => setDraft(e.target.value)} placeholder="+ grup lain, tekan Enter"
            aria-label="Tambah grup" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTyped() } }} onBlur={addTyped} />
        </div>
      )}
      {guests && guests.length > 0 && (
        <p className="ed-aud-count">
          <strong>{invited.length}</strong> dari {guests.filter(g => !g.is_walk_in).length} tamu diundang ke acara ini
          {picked > 0 && ` · ${picked} dipilih satu per satu`}
          {it.id && <> · <a href={`/dashboard/${slug}?tab=tamu&acara=${it.id}`}>Atur di daftar tamu</a></>}
        </p>
      )}
    </div>
  )
}

function EventsSection({ inv, reload, notify, patchInv }) {
  const t = makeT(inv.copy_variant)
  // The rows are the couple's working copy: loaded once, then saved row by row.
  const [items, setItems] = useState(() => withKeys(inv.events.map(toDraft)))
  const items_ = useOpenItems()
  // Unsaved changes show in the live preview too.
  const { setDraft } = useEditor()
  useEffect(() => { setDraft('events', { events: previewEvents(items, inv.events) }) }, [items, inv.events, setDraft])
  useEffect(() => () => setDraft('events', undefined), [setDraft])
  const [guests, setGuests] = useState(null)
  useEffect(() => {
    api.get(`/invitations/${inv.slug}/guests/`).then(res => setGuests(res.data.guests || [])).catch(() => {})
  }, [inv.slug])
  const guestGroups = useMemo(() => [...new Set((guests || []).map(g => g.group.trim()).filter(Boolean))].sort(), [guests])

  const update = (i, k, v) => setItems(arr => arr.map((it, j) => j === i ? { ...it, [k]: v } : it))
  // Names the owner offers after the built-in types (backoffice → Jenis acara).
  // Picking one saves an "Acara" (lainnya) under that name, so a new one needs no code.
  const [presets, setPresets] = useState([])
  useEffect(() => { api.get('/event-presets/').then(res => setPresets(res.data || [])).catch(() => {}) }, [])
  const typeValue = it => (it.event_type === 'lainnya' && presets.includes(it.title) ? `preset:${it.title}` : it.event_type)
  const pickType = (i, value) => setItems(arr => arr.map((it, j) => {
    if (j !== i) return it
    if (value.startsWith('preset:')) return { ...it, event_type: 'lainnya', title: value.slice(7) }
    // leaving a preset: its name was only the type, so it goes too
    return { ...it, event_type: value, title: presets.includes(it.title) ? '' : it.title }
  }))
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

  // Each event saves itself once it has a start, a place and an address.
  const list = useListAutosave('events', items, setItems, {
    fields: eventFields,
    missing: eventMissing,
    save: useCallback(it => {
      const payload = {
        event_type: it.event_type, title: it.title, timezone: it.timezone,
        start: fromLocalInput(it.startLocal, it.timezone), end: it.endLocal ? fromLocalInput(it.endLocal, it.timezone) : null,
        venue_name: it.venue_name, address: it.address, maps_link: it.maps_link, dress_code: it.dress_code,
        is_primary: it.is_primary, order: it.id ? it.order : items_order(it),
        invited_only: Boolean(it.restricted), groups: it.restricted ? it.groups : [],
      }
      try { localStorage.setItem(LAST_TZ_KEY, it.timezone) } catch { /* private mode */ }
      return (it.id ? api.put(`/my/invitations/${inv.slug}/events/${it.id}/`, payload) : api.post(`/my/invitations/${inv.slug}/events/`, payload)).then(r => r.data)
    }, [inv.slug]), // eslint-disable-line react-hooks/exhaustive-deps
    onSaved: useCallback(data => {
      patchInv(p => ({ events: upsertById(p.events, data) }))
      return { id: data.id, order: data.order }
    }, [patchInv]),
    remove: useCallback(it => api.delete(`/my/invitations/${inv.slug}/events/${it.id}/`), [inv.slug]),
    onRemoved: useCallback(it => patchInv(p => ({ events: p.events.filter(e => e.id !== it.id) })), [patchInv]),
  })
  const latestItems = useRef(items)
  latestItems.current = items
  function items_order(it) { return Math.max(0, latestItems.current.findIndex(r => r._k === it._k)) }
  const delOne = it => list.drop(it, notify, 'Acara dihapus')

  return (
    <div className="ed-card">
      <h2>Rangkaian Acara</h2>
      <p className="ed-card-sub">Semua acara pernikahan kalian. Hitung mundur mengarah ke acara utama.</p>
      {items.length === 0 && (
        <div className="ed-empty-state">
          <p><b>Belum ada acara.</b> Tambahkan akad, pemberkatan, resepsi, atau acara adat. Tamu melihat tanggal, tempat, dan peta setiap acara.</p>
        </div>
      )}
      {items.map((it, i) => (
        <Item key={it._k} open={items_.isOpen(it._k, !it.id)} onToggle={() => items_.toggle(it._k, !it.id)}
          title={<>{it.title || t(`events.type.${it.event_type}`)}{it.is_primary && <span className="ed-pill">Acara utama</span>}</>}
          summary={[whenLabel(it.startLocal, TZ_LABEL[it.timezone]), it.venue_name, it.restricted && (it.groups.length > 0 ? `Diundang: ${it.groups.join(', ')}` : 'Hanya tamu yang diundang')].filter(Boolean).join(' · ') || 'Belum diisi'}
          controls={<>
              <div className="ed-reorder">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naik">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Turun">↓</button>
              </div>
              <button className="ed-mini ed-btn-danger" onClick={() => delOne(it)}>Hapus</button>
            </>}>
          <div className="ed-row2">
            <div className="ed-field ed-field-wide"><span className="ed-label-like" id={`evt-${i}-type`}>Jenis acara</span>
              <div className="ed-chips" role="radiogroup" aria-labelledby={`evt-${i}-type`}>
                {[...EVENT_TYPES.filter(type => type !== 'lainnya').map(type => [type, t(`events.type.${type}`)]),
                  ...presets.map(name => [`preset:${name}`, name]), ['lainnya', 'Acara lain']].map(([value, label]) => (
                  <button key={value} type="button" role="radio" aria-checked={typeValue(it) === value} className="ed-chip" onClick={() => pickType(i, value)}>{label}</button>
                ))}
              </div>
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
            <div className="ed-field"><span className="ed-label-like" id={`evt-${i}-tz-l`}>Zona waktu</span>
              <Segmented label="Zona waktu" id={`evt-${i}-tz`} value={it.timezone} onChange={v => update(i, 'timezone', v)}
                options={EVENT_TIMEZONES.map(tz => ({ value: tz, label: TZ_LABEL[tz], title: tz }))} />
            </div>
            <div className="ed-field"><label htmlFor={`evt-${i}-primary`}>Acara utama</label>
              <label className="ed-check"><input id={`evt-${i}-primary`} type="radio" name="primary-event" checked={Boolean(it.is_primary)} onChange={() => setItems(arr => arr.map((x, j) => ({ ...x, is_primary: j === i })))} /> Hitung mundur ke acara ini</label>
            </div>
          </div>
          <div className="ed-field"><label htmlFor={`evt-${i}-venue`}>Nama tempat</label><input id={`evt-${i}-venue`} className="ed-input" value={it.venue_name} onChange={e => update(i, 'venue_name', e.target.value)} /></div>
          <div className="ed-field"><label htmlFor={`evt-${i}-addr`}>Alamat</label><textarea id={`evt-${i}-addr`} className="ed-textarea" value={it.address} onChange={e => update(i, 'address', e.target.value)} /></div>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`evt-${i}-maps`}>Link Google Maps atau koordinat</label><input id={`evt-${i}-maps`} className="ed-input" value={it.maps_link} onChange={e => update(i, 'maps_link', e.target.value)} placeholder="https://maps.app.goo.gl/… atau -7.80, 110.36" /><MapsHint value={it.maps_link} /></div>
            <div className="ed-field"><label htmlFor={`evt-${i}-dress`}>Dress code (opsional)</label><input id={`evt-${i}-dress`} className="ed-input" value={it.dress_code} onChange={e => update(i, 'dress_code', e.target.value)} /></div>
          </div>
          <EventAudience it={it} i={i} update={update} knownGroups={guestGroups} guests={guests} slug={inv.slug} />
          <RowState missing={eventMissing(it)} changed={list.changed(it)} />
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
const fileSig = f => (f ? `${f.name}:${f.size}:${f.lastModified}` : null)
const storyFields = it => ({ title: it.title || '', description: it.description || '', date: it.date || '', photo: fileSig(it._photo) })
const storyMissing = it => [!it.title?.trim() && 'Judul', !it.description?.trim() && 'Cerita'].filter(Boolean)
const accountFields = it => ({ t: it.account_type, b: it.bank_name || '', n: it.account_number || '', a: it.account_name || '', q: fileSig(it._qris) })
const accountMissing = it => [
  !it.bank_name?.trim() && 'Nama bank / e-wallet',
  it.account_type !== 'qris' && !String(it.account_number || '').trim() && 'Nomor',
  !it.account_name?.trim() && 'Atas nama',
  it.account_type === 'qris' && !it.qris_image && !it._qris && 'Gambar QRIS',
].filter(Boolean)
function StoriesSection({ inv, reload, notify, patchInv }) {
  // A picked photo rides on its row (_photo) and uploads after the text saves.
  const [items, setItems] = useState(() => withKeys(inv.stories))
  const items_ = useOpenItems()
  const update = (i, k, v) => setItems(arr => arr.map((it, j) => j === i ? { ...it, [k]: v } : it))
  const addDraft = (title = '') => setItems(arr => withKeys([...arr, { title, description: '', date: '', order: arr.length }]))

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

  const list = useListAutosave('stories', items, setItems, {
    fields: storyFields,
    missing: storyMissing,
    save: useCallback(async it => {
      const payload = { title: it.title, description: it.description, date: it.date || null, order: it.order ?? 0 }
      const res = it.id
        ? await api.put(`/my/invitations/${inv.slug}/stories/${it.id}/`, payload)
        : await api.post(`/my/invitations/${inv.slug}/stories/`, payload)
      if (!it._photo) return res.data
      const fd = new FormData()
      fd.append('photo', await compressImage(it._photo))
      return (await api.patch(`/my/invitations/${inv.slug}/stories/${res.data.id}/`, fd)).data
    }, [inv.slug]),
    onSaved: useCallback(data => {
      patchInv(p => ({ stories: upsertById(p.stories, data) }))
      return { id: data.id, photo: data.photo, photo_meta: data.photo_meta, _photo: undefined }
    }, [patchInv]),
    remove: useCallback(it => api.delete(`/my/invitations/${inv.slug}/stories/${it.id}/`), [inv.slug]),
    onRemoved: useCallback(it => patchInv(p => ({ stories: p.stories.filter(x => x.id !== it.id) })), [patchInv]),
  })
  async function removePhoto(it, i) {
    if (it._photo) { update(i, '_photo', undefined); return }
    try {
      const { data } = await api.patch(`/my/invitations/${inv.slug}/stories/${it.id}/`, { photo: null })
      update(i, 'photo', null)
      patchInv(p => ({ stories: upsertById(p.stories, data) }))
    } catch { notify('Gagal menghapus foto') }
  }
  const delOne = it => list.drop(it, notify, 'Kisah dihapus')

  return (
    <div className="ed-card">
      <h2>Kisah Cinta</h2>
      <p className="ed-card-sub">Perjalanan cinta kalian (opsional).</p>
      {items.length === 0 && (
        <div className="ed-empty-state">
          <p><b>Ceritakan perjalanan kalian</b> dalam beberapa momen, mis. pertama bertemu, lamaran, dan hari bahagia.</p>
          <p className="ed-hint">Bagian ini boleh dilewati. Tanpa kisah, bagian ini tidak tampil di undangan.</p>
          <div className="ed-add-row">
            {['Pertama bertemu', 'Lamaran', 'Menuju hari bahagia'].map(title => (
              <button key={title} type="button" className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => addDraft(title)}>+ {title}</button>
            ))}
          </div>
        </div>
      )}
      {items.map((it, i) => (
        <Item key={it._k} open={items_.isOpen(it._k, !it.id)} onToggle={() => items_.toggle(it._k, !it.id)}
          title={it.title || 'Kisah baru'} summary={[dateLabel(it.date), it.photo && 'dengan foto', it.description && `${it.description.slice(0, 60)}${it.description.length > 60 ? '…' : ''}`].filter(Boolean).join(' · ')}
          controls={<>
              <div className="ed-reorder">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naik">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Turun">↓</button>
              </div>
              <button className="ed-mini ed-btn-danger" onClick={() => delOne(it)}>Hapus</button>
            </>}>
          <div className="ed-row2">
            <div className="ed-field"><label htmlFor={`sty-${i}-title`}>Judul</label><input id={`sty-${i}-title`} className="ed-input" value={it.title} onChange={e => update(i, 'title', e.target.value)} /></div>
            <div className="ed-field"><label htmlFor={`sty-${i}-date`}>Tanggal (opsional)</label><input id={`sty-${i}-date`} className="ed-input" type="date" value={it.date || ''} onChange={e => update(i, 'date', e.target.value)} /></div>
          </div>
          <div className="ed-field"><label htmlFor={`sty-${i}-desc`}>Cerita</label><textarea id={`sty-${i}-desc`} className="ed-textarea" value={it.description} onChange={e => update(i, 'description', e.target.value)} /></div>
          <PhotoDrop id={`sty-${i}-photo`} label="Foto (opsional)" shape="wide" crop="wide" current={it.photo} pending={it._photo}
            hint="Satu foto untuk momen ini, tampil di atas ceritanya. Boleh dilewati." onFile={f => update(i, '_photo', f)} />
          {(it.photo || it._photo) && <button type="button" className="ed-mini ed-btn-danger ed-photo-remove" onClick={() => removePhoto(it, i)}>{it._photo ? 'Batalkan foto' : 'Hapus foto'}</button>}
          <RowState missing={storyMissing(it)} changed={list.changed(it)} />
        </Item>
      ))}
      {items.length > 0 && <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => addDraft()}>+ Tambah kisah</button>}
    </div>
  )
}

/* ---------------- Gallery ---------------- */
// The gallery's video links (Invitation.gallery_videos): YouTube plays in the gallery
// with its own thumbnail; any other link opens in a new tab. Saved together.
const VIDEOS_MAX = 6
function VideoLinks({ inv, patchInv, notify }) {
  const saved = inv.gallery_videos || []
  const savedPlace = inv.gallery_videos_place || 'before'
  const [rows, setRows] = useState(saved.length ? saved : [''])
  const [place, setPlace] = useState(savedPlace)
  const [busy, setBusy] = useState(false)
  const clean = rows.map(r => r.trim()).filter(Boolean)
  const bad = clean.filter(r => !parseStream(r))
  const changed = JSON.stringify(clean) !== JSON.stringify(saved) || place !== savedPlace
  const move = (i, step) => setRows(rs => {
    const j = i + step
    if (j < 0 || j >= rs.length) return rs
    const next = [...rs]
    ;[next[i], next[j]] = [next[j], next[i]]
    return next
  })

  async function save() {
    if (bad.length) { notify('Ada tautan video yang belum benar'); return }
    setBusy(true)
    try {
      await api.patch(`/my/invitations/${inv.slug}/`, { gallery_videos: clean, gallery_videos_place: place })
      patchInv({ gallery_videos: clean, gallery_videos_place: place })
      setRows(clean.length ? clean : [''])
      notify(clean.length ? 'Video tersimpan' : 'Video dihapus')
    } catch (e) { notify(errorText(e)) } finally { setBusy(false) }
  }

  return (
    <div className="ed-field ed-videos">
      <label htmlFor="gal-video-0">Video</label>
      <p className="ed-hint">Tempel tautan YouTube (tampil dengan thumbnail dan bisa diputar di undangan), atau tautan Instagram/TikTok. Maksimal {VIDEOS_MAX}. Urutan di sini sama dengan urutan di undangan.</p>
      {rows.map((r, i) => {
        const v = r.trim() ? parseStream(r) : null
        return (
          <div className="ed-video-row" key={i}>
            <input id={`gal-video-${i}`} className="ed-input" type="url" inputMode="url" value={r} placeholder="https://youtu.be/…"
              aria-label={`Tautan video ${i + 1}`} onChange={e => setRows(rs => rs.map((x, j) => (j === i ? e.target.value : x)))} />
            <div className="ed-video-tools">
              {rows.length > 1 && <>
                <button type="button" className="ed-video-del" disabled={i === 0} aria-label={`Naikkan video ${i + 1}`} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className="ed-video-del" disabled={i === rows.length - 1} aria-label={`Turunkan video ${i + 1}`} onClick={() => move(i, 1)}>↓</button>
              </>}
              <button type="button" className="ed-video-del" aria-label={`Hapus video ${i + 1}`}
                onClick={() => setRows(rs => (rs.length > 1 ? rs.filter((_, j) => j !== i) : ['']))}>{Icon.close}</button>
            </div>
            {r.trim() && <p className={`ed-hint ${v ? '' : 'ed-hint-bad'}`}>{!v ? 'Tautan belum benar' : v.youtubeId ? 'YouTube: tampil dengan thumbnail' : `${v.platform || 'Tautan'}: dibuka di tab baru`}</p>}
          </div>
        )
      })}
      {clean.length > 0 && inv.photos.length > 0 && (
        <div className="ed-video-place" role="radiogroup" aria-label="Letak video di galeri">
          <span>Letak video:</span>
          {[['before', 'Di atas foto'], ['after', 'Di bawah foto']].map(([val, label]) => (
            <label key={val}><input type="radio" name="gal-video-place" value={val} checked={place === val} onChange={() => setPlace(val)} /> {label}</label>
          ))}
        </div>
      )}
      <div className="ed-video-actions">
        {rows.length < VIDEOS_MAX && <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setRows(rs => [...rs, ''])}>+ Tambah video</button>}
        {changed && <button type="button" className="dg-btn dg-btn-ink dg-btn-sm" disabled={busy || bad.length > 0} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan video'}</button>}
      </div>
    </div>
  )
}

function GallerySection({ inv, reload, notify, patchInv }) {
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
      <p className="ed-card-sub">Foto dan video prewedding dan momen kalian. {inv.photos.length > 0 && `${inv.photos.length} foto.`}</p>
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
      {inv.photos.length === 0 && <p className="ed-hint">Tanpa foto atau video, galeri tidak tampil di undangan. 6 sampai 12 foto biasanya pas.</p>}
      <VideoLinks inv={inv} patchInv={patchInv} notify={notify} />
    </div>
  )
}

/* ---------------- Gifts ---------------- */
function GiftsSection({ inv, reload, notify, patchInv }) {
  // A QRIS picture rides on its row (_qris) and goes up with the row.
  const [items, setItems] = useState(() => withKeys(inv.bank_accounts))
  const items_ = useOpenItems()
  const update = (i, k, v) => setItems(arr => arr.map((it, j) => j === i ? { ...it, [k]: v } : it))
  const addDraft = (account_type = 'bank') => setItems(arr => withKeys([...arr, { account_type, bank_name: account_type === 'qris' ? 'QRIS' : '', account_number: '', account_name: '', order: arr.length }]))
  const list = useListAutosave('accounts', items, setItems, {
    fields: accountFields,
    missing: accountMissing,
    save: useCallback(it => {
      const fd = new FormData()
      ;['account_type', 'bank_name', 'account_number', 'account_name', 'order'].forEach(k => fd.append(k, it[k] ?? ''))
      if (it._qris) fd.append('qris_image', it._qris)
      return (it.id ? api.put(`/my/invitations/${inv.slug}/bank-accounts/${it.id}/`, fd) : api.post(`/my/invitations/${inv.slug}/bank-accounts/`, fd)).then(r => r.data)
    }, [inv.slug]),
    onSaved: useCallback(data => {
      patchInv(p => ({ bank_accounts: upsertById(p.bank_accounts, data) }))
      return { id: data.id, qris_image: data.qris_image, logo: data.logo, _qris: undefined }
    }, [patchInv]),
    remove: useCallback(it => api.delete(`/my/invitations/${inv.slug}/bank-accounts/${it.id}/`), [inv.slug]),
    onRemoved: useCallback(it => patchInv(p => ({ bank_accounts: p.bank_accounts.filter(x => x.id !== it.id) })), [patchInv]),
  })
  const delOne = it => list.drop(it, notify, 'Rekening dihapus')

  return (
    <div className="ed-card">
      <h2>Amplop digital</h2>
      <p className="ed-card-sub">Rekening bank, e-wallet, atau QRIS untuk tamu yang ingin memberi.</p>
      {items.length === 0 && (
        <div className="ed-empty-state">
          <p><b>Belum ada rekening.</b> Tamu bisa menyalin nomor rekening atau memindai QRIS dengan satu ketukan.</p>
          <p className="ed-hint">Bagian ini boleh dilewati. Kalian juga bisa memakai wishlist atau alamat kado di bawah.</p>
        </div>
      )}
      {items.map((it, i) => (
        <Item key={it._k} open={items_.isOpen(it._k, !it.id)} onToggle={() => items_.toggle(it._k, !it.id)}
          title={it.bank_name || 'Rekening baru'} summary={[it.account_type === 'qris' ? 'QRIS' : it.account_number, it.account_name && `a.n. ${it.account_name}`].filter(Boolean).join(' · ')}
          controls={<button className="ed-mini ed-btn-danger" onClick={() => delOne(it)}>Hapus</button>}>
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
            <PhotoDrop id={`gift-${i}-qris`} label="Gambar QRIS" current={it.qris_image} pending={it._qris} onFile={f => update(i, '_qris', f)} />
          )}
          <RowState missing={accountMissing(it)} changed={list.changed(it)} />
        </Item>
      ))}
      <div className="ed-add-row">
        <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => addDraft('bank')}>+ Rekening bank</button>
        <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => addDraft('ewallet')}>+ E-wallet</button>
        <button className="ed-btn-ghost ed-btn ed-btn-sm" onClick={() => addDraft('qris')}>+ QRIS</button>
      </div>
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
  // Once opened, the preview stays loaded and is only hidden, so switching
  // back to it (Edit / Pratinjau on phones) is instant instead of a reload.
  const [previewLoaded, setPreviewLoaded] = useState(showPreview)
  useEffect(() => { if (showPreview) setPreviewLoaded(true) }, [showPreview])
  const editor = useEditorState()
  const unsaved = editor.dirty.size > 0 || editor.status.pending > 0

  // A toast; with an action ("Urungkan") it stays 6s and its button runs it.
  const toastTimer = useRef(null)
  const notify = useCallback((msg, action) => {
    clearTimeout(toastTimer.current)
    setToast(msg ? { msg, action } : '')
    toastTimer.current = setTimeout(() => setToast(''), action ? 6000 : 2200)
  }, [])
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
    function onBeforeUnload(e) { if (unsaved) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [unsaved])

  function guardNav(e) {
    if (unsaved && !window.confirm('Ada perubahan yang belum tersimpan. Tetap tinggalkan halaman?')) {
      e.preventDefault()
    }
  }

  const load = useCallback(() => {
    api.get(`/my/invitations/${slug}/`)
      .then(res => { setInv(res.data); setStatus('ok') })
      .catch(err => {
        if (err.response?.status === 404) navigate('/my')
        else if (err.response?.status === 401) navigate('/dashboard')
        else setStatus('error')
      })
  }, [navigate, slug])
  useEffect(() => { load() }, [load])

  // Merge saved fields into the invitation without refetching it, so other
  // cards' unsaved list entries stay as they are.
  const patchInv = useCallback(p => setInv(prev => ({ ...prev, ...(typeof p === 'function' ? p(prev) : p) })), [])
  // After a list saves: refetch, but take only that list from the answer.
  const refresh = useCallback(keys => api.get(`/my/invitations/${slug}/`)
    .then(({ data }) => patchInv(Object.fromEntries(keys.map(k => [k, data[k]]))))
    .catch(() => notify('Gagal memuat ulang')), [slug, patchInv, notify])
  const reloadEvents = useCallback(() => refresh(['events']), [refresh])
  const reloadStories = useCallback(() => refresh(['stories']), [refresh])
  const reloadPhotos = useCallback(() => refresh(['photos']), [refresh])
  const reloadAccounts = useCallback(() => refresh(['bank_accounts']), [refresh])

  // One step on screen: the one in the address, else the first unfinished.
  const location = useLocation()
  const [fresh, setFresh] = useState(() => Boolean(location.state?.fresh))
  const initialStep = useMemo(() => {
    if (!inv) return null
    const fromHash = (location.hash || '').replace('#sec-', '')
    if (SECTIONS.some(x => x.id === fromHash)) return fromHash
    return firstOpenStep(inv, checksFor(inv, { figures: Boolean(figureSet(manifestFor(inv.theme), inv.portrait_style, hasCouplePhotos(inv))) }))
  }, [Boolean(inv)]) // eslint-disable-line react-hooks/exhaustive-deps
  const active = useStep(status === 'ok', initialStep) || SECTIONS[0].id

  // Live preview: the draft goes to the iframe as the couple types, and the
  // preview scrolls to the section being edited.
  const iframeRef = useRef(null)
  const [previewPart, setPreviewPart] = useState('isi')
  const [asGuest, setAsGuest] = useState('')
  const merged = useMergedInvitation(inv, editor.drafts)
  const latest = useRef({ merged, active, asGuest })
  latest.current = { merged, active, asGuest }
  useEffect(() => {
    if (!merged) return
    const t = setTimeout(() => postToPreview(iframeRef.current, { type: DRAFT, invitation: latest.current.merged }), 120)
    return () => clearTimeout(t)
  }, [merged])
  useEffect(() => {
    if (!showPreview) return
    setPreviewPart('isi')   // a new step shows its part of the invitation, not the cover
    const t = setTimeout(() => postToPreview(iframeRef.current, { type: FOCUS, section: latest.current.active }), 350)
    return () => clearTimeout(t)
  }, [active, showPreview])
  useEffect(() => {
    function onMessage(e) {
      if (e.origin !== window.location.origin || e.source !== iframeRef.current?.contentWindow || e.data?.type !== READY) return
      postToPreview(iframeRef.current, { type: DRAFT, invitation: latest.current.merged })
      postToPreview(iframeRef.current, { type: FOCUS, section: latest.current.active })
      if (latest.current.asGuest) postToPreview(iframeRef.current, { type: GUEST, name: latest.current.asGuest })
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const logout = () => logoutSession(navigate)
  function copyLink() {
    copyText(invitationUrl(inv.slug)).then(() => notify('Link undangan disalin'))
  }

  const checks = inv ? checksFor(inv, { figures: Boolean(figureSet(manifestFor(inv.theme), inv.portrait_style, hasCouplePhotos(inv))) }) : []
  if (status === 'loading') return <div className="dg"><PageSkeleton label="Memuat editor" dark={false} cards={2} /></div>
  if (status === 'error') return <div className="dg ed ed-state"><p>Gagal memuat. Coba muat ulang.</p></div>

  const cardProps = { inv, patchInv, notify }
  const stepIndex = Math.max(0, SECTIONS.findIndex(x => x.id === active))
  const prevStep = SECTIONS[stepIndex - 1]
  const nextStep = SECTIONS[stepIndex + 1]
  return (
    <EditorProvider value={editor.ctx}>
    <div className="dg ed" ref={rootRef}>
      <header className="ed-top" ref={topRef}>
      <EditorHeader
        inv={inv}
        saveStatus={<SaveStatus status={editor.status} unsaved={editor.dirty.size > 0} onRetry={editor.retry} />}
        showPreview={showPreview}
        onTogglePreview={() => setShowPreview(v => !v)}
        onCopyLink={copyLink}
        onPublish={() => goTo('sec-publikasi')}
        guardNav={guardNav}
        onLogout={e => { guardNav(e); if (!e.defaultPrevented) logout() }}
      />

      <StepTabs inv={inv} checks={checks} active={active} />
      </header>

      <div className={`ed-main ${showPreview ? 'with-preview' : ''}`}>
      <StepRail inv={inv} checks={checks} active={active} />
      <div className="ed-body">
        {fresh && (
          <div className="ed-welcome" role="status">
            <p><b>Draf kalian sudah tersimpan.</b> Nama, tema, dan tanggal sudah terisi. Lengkapi acara &amp; lokasi, lalu foto dan amplop.</p>
            <button type="button" className="ed-icon-btn" onClick={() => setFresh(false)} aria-label="Tutup">{Icon.close}</button>
          </div>
        )}
        <p className="ed-step-eyebrow">Langkah {stepIndex + 1} dari {SECTIONS.length} · {SECTIONS[stepIndex].long || SECTIONS[stepIndex].label}</p>
        <section className="ed-anchor" id="sec-mempelai" hidden={active !== 'mempelai'}><CoupleSection {...cardProps} /></section>
        <section className="ed-anchor" id="sec-acara" hidden={active !== 'acara'}>
          <EventsSection inv={inv} reload={reloadEvents} notify={notify} patchInv={patchInv} />
          <GuestInfoCard {...cardProps} />
        </section>
        <section className="ed-anchor" id="sec-tema" hidden={active !== 'tema'}><ThemeSection {...cardProps} /></section>
        <section className="ed-anchor" id="sec-galeri" hidden={active !== 'galeri'}><GallerySection inv={inv} reload={reloadPhotos} notify={notify} patchInv={patchInv} /></section>
        <section className="ed-anchor" id="sec-amplop" hidden={active !== 'amplop'}>
          <GiftsSection inv={inv} reload={reloadAccounts} notify={notify} patchInv={patchInv} />
          <GiftExtrasCard {...cardProps} />
        </section>
        <section className="ed-anchor" id="sec-teks" hidden={active !== 'teks'}><TextSection {...cardProps} /></section>
        <section className="ed-anchor" id="sec-kisah" hidden={active !== 'kisah'}><StoriesSection inv={inv} reload={reloadStories} notify={notify} patchInv={patchInv} /></section>
        <section className="ed-anchor" id="sec-publikasi" hidden={active !== 'publikasi'}><PublishCard inv={inv} checks={checks} reload={load} notify={notify} /></section>
        <nav className="ed-stepnav" aria-label="Pindah langkah">
          {prevStep
            ? <button type="button" className="ed-link" onClick={() => goTo(`sec-${prevStep.id}`)}>{Icon.back}{prevStep.label}</button>
            : <span />}
          {nextStep && (
            <button type="button" className="ed-btn" onClick={() => goTo(`sec-${nextStep.id}`)}>
              {nextStep.id === 'publikasi' ? 'Lanjut: Publikasikan' : `Lanjut: ${nextStep.label}`}{Icon.arrow}
            </button>
          )}
        </nav>
        <StatusStrip inv={inv} checks={checks} />
      </div>

      {previewLoaded && (
        <div className="ed-preview" hidden={!showPreview}>
          <div className="ed-preview-head">
            <span>Pratinjau</span>
            <Segmented small label="Bagian pratinjau" value={previewPart} onChange={v => {
              setPreviewPart(v)
              postToPreview(iframeRef.current, { type: FOCUS, section: v === 'sampul' ? 'sampul' : (active === 'tema' || active === 'publikasi' ? 'acara' : active) })
            }} options={[{ value: 'sampul', label: 'Sampul' }, { value: 'isi', label: 'Isi' }]} />
            <a className="ed-icon-btn" href={`/${inv.slug}`} target="_blank" rel="noopener noreferrer" aria-label="Buka di tab baru" title="Buka di tab baru">{Icon.external}</a>
            <button type="button" className="ed-icon-btn ed-preview-close" onClick={() => setShowPreview(false)} aria-label="Tutup pratinjau" title="Tutup pratinjau">{Icon.close}</button>
          </div>
          <label className="ed-asguest">
            <span>Lihat sebagai tamu</span>
            <input className="ed-input" value={asGuest} maxLength={60} placeholder="mis. Bapak Ahmad Fauzi" autoComplete="off"
              onChange={e => { setAsGuest(e.target.value); setPreviewPart('sampul'); postToPreview(iframeRef.current, { type: GUEST, name: e.target.value }); postToPreview(iframeRef.current, { type: FOCUS, section: 'sampul' }) }} />
          </label>
          <iframe ref={iframeRef} title="Pratinjau undangan" src={`/${inv.slug}?preview=1`} />
        </div>
      )}
      </div>

      <BottomBar inv={inv} active={active} showPreview={showPreview} setShowPreview={setShowPreview} />
      {toast && (
        <div className="ed-toast" role="status" key={toast.msg}>
          <span>{toast.msg}</span>
          {toast.action && <button type="button" onClick={() => { toast.action.run(); setToast('') }}>{toast.action.label}</button>}
          {toast.action && <i className="ed-toast-drain" aria-hidden="true" />}
        </div>
      )}
    </div>
    </EditorProvider>
  )
}
