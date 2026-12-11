import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../api/client.js'
import AuthShell from '../brand/AuthShell.jsx'
import { waLink } from '../brand/site.js'
import { authProblem, AuthAlert } from './authShared.jsx'
import './Auth.css'

export default function ForgotPasswordPage() {
  // Whatever was typed on Masuk comes along.
  const location = useLocation()
  const [ident, setIdent] = useState(() => location.state?.ident || '')
  const [sent, setSent] = useState(false)
  const [problem, setProblem] = useState(null)
  const [loading, setLoading] = useState(false)
  const helpLink = waLink(`Halo admin Vowvella, saya lupa kata sandi akun "${ident}". Mohon bantuannya.`)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setProblem(null)
    try {
      await api.post('/auth/password-reset/', { username_or_email: ident.trim() })
      setSent(true)   // the same answer whether or not the account exists
    } catch (err) {
      setProblem(authProblem(err))   // only a network or rate problem lands here
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div className="auth-card">
        <h1>Lupa kata sandi</h1>
        {sent ? (
          <div className="auth-sent" role="status">
            <p className="auth-sub">
              Jika akun itu ada dan punya email, tautan untuk mengatur ulang kata sandi sudah kami kirim ke sana.
              Cek kotak masuk dan folder spam kalian. Tautannya berlaku beberapa hari.
            </p>
            <p className="auth-hint">
              Akun tanpa email, atau emailnya tidak datang? <a href={helpLink} target="_blank" rel="noopener noreferrer">Minta bantuan admin lewat WhatsApp</a>.
            </p>
            <p className="auth-foot"><button type="button" className="auth-linkbtn" onClick={() => setSent(false)}>Coba data lain</button></p>
            <p className="auth-foot"><Link to="/dashboard">Kembali ke halaman masuk</Link></p>
          </div>
        ) : (
          <>
            <p className="auth-sub">Tulis nomor WhatsApp, email, atau username akun kalian. Kami kirim tautan untuk membuat kata sandi baru ke email akun itu.</p>
            <AuthAlert problem={problem} help={helpLink} />
            <form onSubmit={handleSubmit}>
              <div className="auth-field">
                <label className="auth-label" htmlFor="fp-ident">Nomor WhatsApp, email, atau username</label>
                <input className="auth-input" id="fp-ident" value={ident} onChange={e => { setIdent(e.target.value); setProblem(null) }}
                  placeholder="mis. 081234567890" autoComplete="username" required />
              </div>
              <button className="auth-btn" type="submit" disabled={loading}>{loading ? 'Mengirim…' : 'Kirim tautan'}</button>
            </form>
            <p className="auth-hint auth-hint-gap">Akun dibuat tanpa email? <a href={helpLink} target="_blank" rel="noopener noreferrer">Admin bisa membantu lewat WhatsApp</a>.</p>
            <p className="auth-foot"><Link to="/dashboard">Kembali ke halaman masuk</Link></p>
          </>
        )}
      </div>
    </AuthShell>
  )
}
