import { Link, useParams } from 'react-router-dom'
import { getTheme } from '../../themes/registry.js'
import { invitationUrl } from '../../utils/publicUrl.js'
import {
  ActionButton, Badge, Card, CopyButton, Data, Empty, PageHead, StatusBadge, TIER, date, dateTime, num, rupiah,
  staffPost, useMe, useStaff, useTitle, waLink,
} from '../ui.jsx'
import { FeedList } from './ActivityPage.jsx'
import { AddonRequest } from './ActivationsPage.jsx'

export default function InvitationDetailPage() {
  const { id } = useParams()
  const state = useStaff(`invitations/${id}/`)
  useTitle(state.data?.names || state.data?.slug || 'Undangan')
  return <Data state={state}>{d => <Detail d={d} reload={state.reload} />}</Data>
}

function Detail({ d, reload }) {
  const act = action => () => staffPost(`invitations/${d.id}/action/`, { action })
  // Only the owner may open a couple's editor, with this backoffice session (admin_access.py).
  const owner = useMe()?.role === 'owner'
  const cover = getTheme(d.theme)?.previewImage
  return (
    <>
      <p className="bo-crumb"><Link to="/backoffice/undangan">← Semua undangan</Link></p>
      <PageHead eyebrow={d.slug} title={d.names || d.slug}
        lead={`${d.theme_name} · ${TIER[d.tier]} · menikah ${date(d.wedding_date)}`}>
        <a className="dg-btn dg-btn-line dg-btn-sm" href={invitationUrl(d.slug)} target="_blank" rel="noopener noreferrer">Buka halaman ↗</a>
        {owner && (
          <a className="dg-btn dg-btn-primary dg-btn-sm" href={`/dashboard/${d.slug}/edit`} target="_blank" rel="noopener noreferrer"
            title="Buka editor pasangan untuk membantu mengisi. Perubahan tercatat di Aktivitas.">
            Edit undangan ↗
          </a>
        )}
        {d.whatsapp && (
          <a className="dg-btn dg-btn-wa dg-btn-sm" href={waLink(d.whatsapp.intl)} target="_blank" rel="noopener noreferrer">
            WhatsApp {d.whatsapp.number}
          </a>
        )}
      </PageHead>

      <div className="bo-detail">
        <div className="bo-stack">
          <Card title="Keadaan" aside={<StatusBadge status={d.status} />}>
            <dl className="bo-facts">
              <div><dt>Tamu</dt><dd className="dg-num">{num(d.guests)} · {num(d.sent)} dikirim</dd></div>
              <div><dt>Dibuka</dt><dd className="dg-num">{num(d.opens)} kali</dd></div>
              <div><dt>RSVP</dt><dd className="dg-num">{num(d.rsvps)} · {num(d.pax)} orang hadir</dd></div>
              <div><dt>Ucapan ditahan</dt><dd className="dg-num">{num(d.wishes_held)}</dd></div>
              <div><dt>Akun</dt><dd>{d.owner || '—'}</dd></div>
              <div><dt>Dibuat</dt><dd>{dateTime(d.created_at)}</dd></div>
              <div><dt>Terakhir diubah</dt><dd>{d.updated_at ? dateTime(d.updated_at) : '—'}</dd></div>
              <div><dt>Aktif sejak</dt><dd>{d.activated_at ? dateTime(d.activated_at) : '—'}</dd></div>
              <div><dt>Berakhir</dt><dd>{date(d.expires_at)}</dd></div>
              <div><dt>Watermark</dt><dd>{d.watermark ? 'tampil' : 'dihapus'}</dd></div>
              <div><dt>Penerima tamu</dt><dd>{d.usher_enabled ? 'aktif' : 'tidak aktif'}</dd></div>
              <div><dt>Kelengkapan</dt><dd>{d.missing.length ? `kurang ${d.missing.join(', ')}` : 'lengkap'}</dd></div>
            </dl>
          </Card>

          <Card title="Acara">
            {d.events.length ? (
              <ul className="bo-list">
                {d.events.map((e, i) => <li key={i}><b>{e.title}</b><span className="bo-quiet">{dateTime(e.start)} · {e.venue}</span></li>)}
              </ul>
            ) : <Empty>Belum ada acara. Tamu tidak akan melihat tanggal dan tempat.</Empty>}
          </Card>

          {d.payments && (
            <Card title="Pembayaran">
              {d.payments.length ? (
                <ul className="bo-list">
                  {d.payments.map(p => (
                    <li key={p.id}>
                      <b className="dg-num">{rupiah(p.amount)}</b>
                      <span className="bo-quiet">{TIER[p.tier]} · {p.channel_label}{p.coupon ? ` · ${p.coupon}` : ''} · {dateTime(p.at)} · {p.recorded_by}</span>
                    </li>
                  ))}
                </ul>
              ) : <Empty>Belum ada pembayaran tercatat.</Empty>}
            </Card>
          )}

          {d.reports.length > 0 && (
            <Card title="Laporan">
              <ul className="bo-list">
                {d.reports.map(r => (
                  <li key={r.id}><b>{r.reason_label}</b><span className="bo-quiet">{r.status_label} · {dateTime(r.created_at)}</span></li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Aktivitas"><FeedList rows={d.feed} /></Card>
        </div>

        <div className="bo-stack">
          {cover && <div className="bo-cover dg-dark"><div className="dg-phone"><img src={cover} alt={`Sampul tema ${d.theme_name}`} /></div></div>}
          <Card title="Tindakan">
            <div className="bo-actions">
              {d.status === 'live'
                ? <ActionButton run={act('deactivate')} onDone={reload}
                    confirm="Nonaktifkan undangan ini? Tamu akan melihat 'belum aktif' sampai diaktifkan lagi.">Nonaktifkan</ActionButton>
                : <ActionButton run={act('activate')} onDone={reload}>Aktifkan sekarang</ActionButton>}
              <ActionButton run={act('extend')} onDone={reload}>Perpanjang 30 hari</ActionButton>
              <ActionButton run={act(d.watermark ? 'watermark_off' : 'watermark_on')} onDone={reload}>
                {d.watermark ? 'Hapus watermark' : 'Pasang watermark'}
              </ActionButton>
              <ActionButton run={act('issue_code')} onDone={reload}
                confirm={d.activation_code ? 'Terbitkan kode baru? Kode lama tidak berlaku lagi.' : undefined}>
                {d.activation_code ? 'Terbitkan kode baru' : 'Terbitkan kode aktivasi'}
              </ActionButton>
            </div>
            {d.activation_code && (
              <div className="bo-code small">
                <div><p className="bo-quiet">Kode aktivasi</p><p className="bo-code-value dg-num">{d.activation_code}</p></div>
                <CopyButton text={d.activation_code} />
              </div>
            )}
            <p className="bo-quiet bo-note">Setiap tindakan dicatat atas nama kamu di Aktivitas.</p>
          </Card>
          {d.kamera && <KameraCard d={d} act={act} reload={reload} />}
          {d.can_record_payment && d.addon_catalogue?.some(a => !d.addons.includes(a.slug)) && (
            <AddonRequest key={d.addons.join()} r={d} onDone={reload} inline />
          )}
          {d.status === 'requested' && (
            <Card><p className="bo-note-strong">Pasangan ini minta aktivasi. Catat pembayarannya di <Link to="/backoffice/aktivasi" className="dg-link">Aktivasi</Link>.</p></Card>
          )}
          {d.wishes_held > 0 && <Badge tone="warn">{d.wishes_held} ucapan menunggu persetujuan pasangan</Badge>}
        </div>
      </div>
    </>
  )
}

// Kamera Tamu: the real window, and a rehearsal (gladi) staff can open before it.
// During a rehearsal guests' shots are tests: not counted, not in the album,
// deleted after the day (kamera.py).
function KameraCard({ d, act, reload }) {
  const k = d.kamera
  const open = k.rehearsal_open
  const link = `${invitationUrl(d.slug)}/photobooth`
  const before = k.opens_at && new Date(k.opens_at) > new Date()
  return (
    <Card title="Kamera Tamu" aside={open ? <Badge tone="warn">Gladi dibuka</Badge> : null}>
      <dl className="bo-facts">
        <div><dt>Paket</dt><dd>{k.tier ? `${k.tier.roll} foto per HP, maks. ${num(k.tier.cap)}` : 'Belum dibeli'}</dd></div>
        <div><dt>Dibuka untuk tamu</dt><dd>{dateTime(k.opens_at)} sampai {dateTime(k.closes_at)}</dd></div>
        {k.rehearsal_from && <div><dt>Gladi sejak</dt><dd>{dateTime(k.rehearsal_from)}</dd></div>}
      </dl>
      {!k.available && <p className="bo-quiet bo-note">Penyimpanan foto (R2) belum diatur: Kamera Tamu belum bisa dipakai.</p>}
      {k.tier && k.available && d.status === 'live' && before && (
        <div className="bo-actions">
          {open
            ? <ActionButton run={act('kamera_rehearsal_off')} onDone={reload}>Tutup gladi</ActionButton>
            : <ActionButton run={act('kamera_rehearsal_on')} onDone={reload}
                confirm="Buka Kamera Tamu sekarang sebagai gladi? Siapa pun dengan tautan undangan bisa memotret; fotonya uji coba, tidak dihitung, tidak masuk album, dan dihapus setelah hari-H.">
                Buka gladi sekarang
              </ActionButton>}
          <a className="dg-btn dg-btn-line dg-btn-sm" href={link} target="_blank" rel="noopener noreferrer">Buka kamera</a>
        </div>
      )}
      <p className="bo-quiet bo-note">
        {open ? 'Gladi berjalan sampai Kamera Tamu dibuka sungguhan di hari-H. Foto gladi tidak dihitung dan tidak masuk album pasangan.'
          : before ? 'Gladi membuka kamera untuk tamu sebelum hari-H, untuk uji coba di HP sungguhan. Fotonya uji coba saja.'
            : 'Waktu gladi sudah lewat: kamera mengikuti jadwal hari-H.'}
      </p>
    </Card>
  )
}
