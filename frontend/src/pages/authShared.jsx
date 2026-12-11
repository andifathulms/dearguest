import { useState } from 'react'

// The sign-in pages share two things: a password field with "Lihat" (a mistyped
// password can't be recovered on an account without an email), and errors that
// say what actually happened instead of always blaming the password.

export function PasswordInput({ id, value, onChange, autoComplete, invalid }) {
  const [show, setShow] = useState(false)
  return (
    <div className="auth-pass">
      <input className="auth-input" id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange}
        required autoComplete={autoComplete} aria-invalid={invalid || undefined} />
      <button type="button" className="auth-pass-toggle" aria-pressed={show} aria-controls={id}
        onClick={() => setShow(s => !s)}>{show ? 'Sembunyikan' : 'Lihat'}</button>
    </div>
  )
}

// err: an axios error. wrong: what to say when the server refuses the details.
export function authError(err, wrong) {
  if (!err?.response) return 'Tidak bisa terhubung. Periksa internet kalian, lalu coba lagi.'
  const { status, data } = err.response
  if (status === 429) return 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.'
  if (status >= 500) return 'Server kami sedang bermasalah. Coba lagi sebentar lagi.'
  if (status === 400 && typeof data?.detail === 'string' && !wrong) return data.detail
  return wrong || 'Ada yang belum benar. Periksa isian kalian.'
}
