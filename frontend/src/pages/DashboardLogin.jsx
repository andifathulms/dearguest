import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import api from '../api/client.js'
import AuthShell from '../brand/AuthShell.jsx'
import GoogleButton from '../brand/GoogleButton.jsx'
import { PasswordInput, authError } from './authShared.jsx'
import './Auth.css'

export default function DashboardLogin() {
  const location = useLocation()
  const justReset = location.state?.reset === true
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const set = k => e => { setForm(f => ({ ...f, [k]: e.target.value })); if (error) setError('') }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/auth/login/', form)
      navigate('/my')
    } catch (err) {
      const refused = [400, 401].includes(err.response?.status)
      setError(authError(err, refused ? 'Nomor, email, atau kata sandinya belum cocok. Periksa lagi, atau atur ulang kata sandi.' : ''))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <div className="auth-card">
        <h1>Selamat datang kembali</h1>
        <p className="auth-sub">Masuk untuk melanjutkan undangan, daftar tamu, dan RSVP kalian.</p>

        {justReset && !error && <div className="auth-ok" role="status">Kata sandi baru sudah tersimpan. Silakan masuk dengannya.</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        <GoogleButton text="signin_with" onError={setError} />
        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label className="auth-label" htmlFor="login-username">Nomor WhatsApp, email, atau username</label>
            <input className="auth-input" id="login-username" type="text" value={form.username}
              onChange={set('username')} placeholder="mis. 081234567890"
              required autoComplete="username" aria-invalid={Boolean(error) || undefined} />
          </div>
          <div className="auth-field">
            <div className="auth-label-row">
              <label className="auth-label" htmlFor="login-password">Kata sandi</label>
              <Link to="/forgot-password" className="auth-mini">Lupa kata sandi?</Link>
            </div>
            <PasswordInput id="login-password" value={form.password} onChange={set('password')}
              autoComplete="current-password" invalid={Boolean(error)} />
          </div>
          <button className="auth-btn" type="submit" disabled={loading}>{loading ? 'Memeriksa…' : 'Masuk'}</button>
        </form>
        <p className="auth-foot">
          Belum punya undangan? <Link to="/register">Coba gratis</Link>
        </p>
      </div>
    </AuthShell>
  )
}
