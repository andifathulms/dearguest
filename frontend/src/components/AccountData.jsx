import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client.js'
import { GoogleIdButton } from '../brand/GoogleButton.jsx'

// Data & privacy for the couple: download everything an invitation holds, or
// delete the account. Both ask for the password again (POST /auth/reauth/), or,
// for an account made with Google, a fresh Google sign-in.
// Retention: guest data goes RETENTION_DAYS after the invitation expires
// (backend retention.py); the couple is emailed a week before.
export default function AccountData({ invitations }) {
  const navigate = useNavigate()
  const [pending, setPending] = useState(null)   // {kind: 'export'|'delete', slug?}
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [hasPassword, setHasPassword] = useState(true)
  useEffect(() => { api.get('/auth/me/').then(({ data }) => setHasPassword(data.has_password !== false)).catch(() => {}) }, [])

  function ask(kind, slug) {
    setPending({ kind, slug })
    setPassword('')
    setError('')
  }

  function confirm(e) {
    e.preventDefault()
    proceed({ password })
  }

  async function proceed(proof) {
    setBusy(true)
    setError('')
    try {
      await api.post('/auth/reauth/', proof)
      if (pending.kind === 'export') {
        // A plain navigation: the browser downloads the ZIP with the cookies.
        window.location.assign(`/api/my/invitations/${pending.slug}/export.zip`)
        setPending(null)
      } else {
        await api.post('/auth/delete-account/')
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(err.response?.status === 403 ? (hasPassword ? 'Kata sandi salah.' : 'Konfirmasi Google gagal.') : 'Gagal. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mi-privacy" aria-labelledby="mi-privacy-title">
      <h2 id="mi-privacy-title">Data &amp; privasi</h2>
      <p>
        Daftar tamu, konfirmasi kehadiran, ucapan, foto, musik dan data rekening dihapus otomatis
        90 hari setelah undangan berakhir. Kami mengirim email seminggu sebelumnya.
      </p>
      <div className="mi-privacy-actions">
        {invitations.map(it => (
          <button key={it.slug} className="dg-btn dg-btn-line dg-btn-sm" onClick={() => ask('export', it.slug)}>Unduh semua data /{it.slug}</button>
        ))}
        <button className="dg-btn dg-btn-line dg-btn-sm mi-danger" onClick={() => ask('delete')}>Hapus akun</button>
      </div>

      {pending && (
        <div className="mi-modal-overlay" onClick={() => !busy && setPending(null)}>
          <form className="mi-modal" onClick={e => e.stopPropagation()} onSubmit={confirm}>
            <h3>{pending.kind === 'export' ? 'Unduh semua data' : 'Hapus akun?'}</h3>
            <p>
              {pending.kind === 'export'
                ? `File ZIP berisi daftar tamu, RSVP, ucapan, acara dan semua foto. ${hasPassword ? 'Masukkan kata sandi' : 'Masuk lagi dengan Google'} untuk melanjutkan.`
                : 'Akun, semua undangan dan seluruh datanya (tamu, RSVP, ucapan, foto, musik) akan dihapus permanen dan tidak bisa dikembalikan.'}
            </p>
            {hasPassword ? (
              <>
                <label className="mi-modal-label" htmlFor="mi-reauth">Kata sandi</label>
                <input id="mi-reauth" className="dg-input" type="password" autoComplete="current-password" required value={password}
                  onChange={e => setPassword(e.target.value)} />
              </>
            ) : (
              <GoogleIdButton text="continue_with" onCredential={credential => proceed({ credential })} />
            )}
            {error && <p className="mi-modal-error" role="alert">{error}</p>}
            <div className="mi-modal-actions">
              <button type="button" className="dg-btn dg-btn-line dg-btn-sm" onClick={() => setPending(null)} disabled={busy}>Batal</button>
              {hasPassword && (
                <button type="submit" className={`dg-btn dg-btn-sm ${pending.kind === 'delete' ? 'dg-btn-line mi-danger' : 'dg-btn-ink'}`} disabled={busy}>
                  {pending.kind === 'export' ? 'Unduh' : 'Hapus permanen'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
