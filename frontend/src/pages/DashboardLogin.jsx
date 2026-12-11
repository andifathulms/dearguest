import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import api from '../api/client.js'
import AuthShell from '../brand/AuthShell.jsx'
import GoogleButton from '../brand/GoogleButton.jsx'
import { PasswordInput, authProblem, AuthAlert } from './authShared.jsx'
import { waLink } from '../brand/site.js'
import './Auth.css'

export default function DashboardLogin() {
  const location = useLocation()
  const justReset = location.state?.reset === true
  const [form, setForm] = useState({ username: '', password: '' })
  const [problem, setProblem] = useState(null)   // { tone, text } from the server or the network
  const [empty, setEmpty] = useState({})         // fields left empty when "Masuk" was pressed
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const set = k => e => { setForm(f => ({ ...f, [k]: e.target.value })); setProblem(null); setEmpty(x => ({ ...x, [k]: false })) }
  const error = problem?.text || ''

  async function handleSubmit(e) {
    e.preventDefault()
    const gaps = { username: !form.username.trim(), password: !form.password }
    if (gaps.username || gaps.password) { setEmpty(gaps); document.getElementById(gaps.username ? 'login-username' : 'login-password')?.focus(); return }
    setLoading(true)
    setProblem(null)
    try {
      await api.post('/auth/login/', form)
      navigate('/my')
    } catch (err) {
      const refused = [400, 401].includes(err.response?.status)
      setProblem(authProblem(err, refused ? 'Nomor, email, atau kata sandinya belum cocok. Periksa lagi, atau atur ulang kata sandi.' : ''))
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
        <AuthAlert problem={problem} help={waLink('Halo admin Vowvella, saya tidak bisa masuk ke akun saya.')} />
        <GoogleButton text="signin_with" onError={text => setProblem({ tone: 'bad', text })} />
        <form onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label className="auth-label" htmlFor="login-username">Nomor WhatsApp, email, atau username</label>
            <input className="auth-input" id="login-username" type="text" value={form.username}
              onChange={set('username')} placeholder="mis. 081234567890"
              required autoComplete="username" aria-invalid={Boolean(error) || empty.username || undefined} aria-describedby={empty.username ? 'login-username-err' : undefined} />
            {empty.username && <p className="auth-hint bad auth-drop" id="login-username-err">Isi nomor WhatsApp, email, atau username.</p>}
          </div>
          <div className="auth-field">
            <div className="auth-label-row">
              <label className="auth-label" htmlFor="login-password">Kata sandi</label>
              <Link to="/forgot-password" state={{ ident: form.username }} className="auth-mini">Lupa kata sandi?</Link>
            </div>
            <PasswordInput id="login-password" value={form.password} onChange={set('password')}
              autoComplete="current-password" invalid={Boolean(error) || empty.password} />
            {empty.password && <p className="auth-hint bad auth-drop">Isi kata sandi.</p>}
          </div>
          <button className="auth-btn" type="submit" disabled={loading}>{loading ? 'Memeriksa…' : 'Masuk'}</button>
        </form>
        <p className="auth-foot">
          Belum punya akun? <Link to="/register">Coba Gratis</Link>
        </p>
      </div>
    </AuthShell>
  )
}
