import { useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import api from '../api/client.js'
import AuthShell from '../brand/AuthShell.jsx'
import { PasswordInput, authError } from './authShared.jsx'
import './Auth.css'

// Django's validators decide (length, common, all-digits); the page checks only
// what it can say before asking: 8 characters and the two fields matching.
const MIN = 8

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const uid = params.get('uid')
  const token = params.get('token')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < MIN) { setError(`Kata sandi minimal ${MIN} karakter.`); return }
    if (password !== confirm) { setError('Dua kata sandi itu belum sama.'); return }
    setLoading(true)
    try {
      await api.post('/auth/password-reset-confirm/', { uid, token, password })
      navigate('/dashboard', { replace: true, state: { reset: true } })
    } catch (err) {
      const detail = err.response?.data?.detail || ''
      if (err.response?.status === 400 && /tautan/i.test(detail)) setExpired(true)
      else setError(authError(err))
    } finally {
      setLoading(false)
    }
  }

  if (!uid || !token || expired) {
    return (
      <AuthShell><div className="auth-card">
        <h1>Tautan sudah tidak berlaku</h1>
        <p className="auth-sub">
          {expired ? 'Tautan ini sudah dipakai atau sudah kedaluwarsa.' : 'Tautannya tidak lengkap, mungkin terpotong saat disalin.'} Minta tautan baru, lalu buka dari email terbaru.
        </p>
        <Link to="/forgot-password" className="auth-btn auth-btn-link">Minta tautan baru</Link>
        <p className="auth-foot"><Link to="/dashboard">Kembali ke halaman masuk</Link></p>
      </div></AuthShell>
    )
  }

  const short = password.length > 0 && password.length < MIN
  const mismatch = confirm.length > 0 && confirm !== password
  return (
    <AuthShell>
      <div className="auth-card">
        <h1>Kata sandi baru</h1>
        <p className="auth-sub">Buat kata sandi baru untuk akun kalian. Setelah tersimpan, kalian bisa langsung masuk.</p>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label className="auth-label" htmlFor="rp-password">Kata sandi baru</label>
            <PasswordInput id="rp-password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" invalid={short} />
            <p className={`auth-hint${short ? ' bad' : password ? ' ok' : ''}`}>
              {short ? `${MIN - password.length} karakter lagi` : `Minimal ${MIN} karakter, jangan hanya angka.`}
            </p>
          </div>
          <div className="auth-field">
            <label className="auth-label" htmlFor="rp-confirm">Ulangi kata sandi</label>
            <PasswordInput id="rp-confirm" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" invalid={mismatch} />
            {mismatch && <p className="auth-hint bad">Belum sama dengan yang di atas.</p>}
          </div>
          <button className="auth-btn" type="submit" disabled={loading}>{loading ? 'Menyimpan…' : 'Simpan kata sandi'}</button>
        </form>
      </div>
    </AuthShell>
  )
}
