import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client.js'
import { Card, Chips, Data, date, errorText, num, useStaff } from '../ui.jsx'

// Readers per day as bars, every bar drawn to the same scale. `small` is the
// editor's sparkline (no labels).
export function DailyBars({ daily, small = false }) {
  const top = Math.max(1, ...daily.map(d => d.views))
  const label = d => `${date(d.day, { day: 'numeric', month: 'short' })}: ${num(d.views)} pembaca`
  return (
    <div className={`bo-days${small ? ' small' : ''}`} role="img"
      aria-label={`Pembaca per hari, ${daily.length} hari terakhir, tertinggi ${num(top)}`}>
      <div className="bo-days-bars">
        {daily.map(d => (
          <span key={d.day} className="bo-day" title={label(d)}>
            <i style={{ height: `${(d.views / top) * 100}%` }} className={d.views ? '' : 'zero'} />
          </span>
        ))}
      </div>
      {!small && (
        <div className="bo-days-axis bo-quiet">
          <span>{date(daily[0].day, { day: 'numeric', month: 'short' })}</span>
          <span>tertinggi {num(top)}/hari</span>
          <span>{date(daily[daily.length - 1].day, { day: 'numeric', month: 'short' })}</span>
        </div>
      )}
    </div>
  )
}

// A breakdown as bars: readers per source, or (field="shares") shares per channel.
export function Sources({ rows, field = 'views', empty = 'Belum ada pembaca.' }) {
  const total = rows.reduce((n, r) => n + r[field], 0)
  if (!total) return <p className="bo-quiet">{empty}</p>
  return (
    <ul className="bo-sources">
      {rows.filter(r => r[field]).sort((a, b) => b[field] - a[field]).map(r => (
        <li key={r.key}>
          <span>{r.label}</span>
          <span className="bo-bar"><i style={{ width: `${(r[field] / total) * 100}%` }} /></span>
          <b className="dg-num">{num(r[field])}</b>
        </li>
      ))}
    </ul>
  )
}

// The Artikel page's analytics: readers over 7/30/90 days, sources, top
// articles, and the public threshold (the owner can change it).
export default function BlogReaders() {
  const [days, setDays] = useState(30)
  const state = useStaff('articles/analytics/', { days })
  return (
    <Card title="Pembaca blog" aside={
      <Chips label="Rentang" value={days} onChange={setDays}
        options={[7, 30, 90].map(n => ({ value: n, label: `${n} hari` }))} />
    }>
      <Data state={state}>
        {d => (
          <div className="bo-readers">
            <div className="bo-readers-main">
              <div className="bo-readers-totals">
                <div><span className="bo-stat-label">{d.days} hari terakhir</span><span className="bo-readers-big dg-num">{num(d.total_period)}</span></div>
                <div><span className="bo-stat-label">Sejak awal</span><span className="bo-readers-big dg-num">{num(d.total_all_time)}</span></div>
                <div><span className="bo-stat-label">Dibagikan · {d.days} hari</span><span className="bo-readers-big dg-num">{num(d.shares_period)}</span></div>
              </div>
              <DailyBars daily={d.daily} />
              <Threshold value={d.public_views_threshold} canChange={d.can_change_settings} onSaved={state.reload} />
            </div>
            <div className="bo-readers-side">
              <h3 className="bo-mini-title">Dari mana</h3>
              <Sources rows={d.by_source} />
              <h3 className="bo-mini-title">Dibagikan lewat</h3>
              <Sources rows={d.shares_by_channel} field="shares" empty="Belum ada yang membagikan." />
              <h3 className="bo-mini-title">Paling dibaca · {d.days} hari</h3>
              {d.top.length ? (
                <ol className="bo-top">
                  {d.top.map(t => (
                    <li key={t.id}>
                      <Link to={`/backoffice/artikel/${t.id}`}>{t.title}</Link>
                      <span className="bo-quiet dg-num">{num(t.views_period)}</span>
                    </li>
                  ))}
                </ol>
              ) : <p className="bo-quiet">Belum ada pembaca di rentang ini.</p>}
            </div>
          </div>
        )}
      </Data>
    </Card>
  )
}

function Threshold({ value, canChange, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.patch('/staff/blog-settings/', { public_views_threshold: Number(draft) })
      setEditing(false)
      onSaved()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <form className="bo-threshold edit" onSubmit={save}>
        <label htmlFor="bo-threshold">Tampilkan jumlah pembaca di publik mulai</label>
        <input id="bo-threshold" className="dg-input" inputMode="numeric" value={draft}
          onChange={e => setDraft(e.target.value.replace(/\D/g, ''))} />
        <span>pembaca</span>
        <button type="submit" className="dg-btn dg-btn-ink dg-btn-sm" disabled={busy || !draft}>Simpan</button>
        <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setEditing(false)}>Batal</button>
        {error && <span className="bo-field-error" role="alert">{error}</span>}
      </form>
    )
  }
  return (
    <p className="bo-threshold bo-quiet">
      Publik melihat jumlah pembaca sebuah artikel setelah mencapai <b>{num(value)}</b> pembaca; di bawah itu angkanya
      disembunyikan. Staf selalu melihatnya.
      {canChange && <button type="button" className="bo-link-btn" onClick={() => { setDraft(String(value)); setEditing(true) }}>Ubah</button>}
    </p>
  )
}
