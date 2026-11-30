import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client.js'
import { storedUtm } from '../utils/funnel.js'

// "Masuk dengan Google" (Google Identity Services). Renders nothing until the
// server says it is configured (GET /auth/google/ returns the client id), so
// the page works the same without it. Google's own button, not a lookalike:
// its terms require that, and it handles the account chooser and One Tap.

let gsi = null   // one script load per page
function loadGsi() {
  gsi ||= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve(window.google)
    s.onerror = () => { gsi = null; reject(new Error('gsi')) }
    document.head.appendChild(s)
  })
  return gsi
}

// Ask the server once per page which client id to use.
let config = null
export function googleClientId() {
  config ||= api.get('/auth/google/').then(({ data }) => data.client_id).catch(() => { config = null; return null })
  return config
}

// The bare button: `onCredential` receives Google's ID token.
export function GoogleIdButton({ onCredential, text = 'continue_with' }) {
  const ref = useRef(null)
  const handler = useRef(onCredential)
  handler.current = onCredential
  const [shown, setShown] = useState(false)

  useEffect(() => {
    let live = true
    googleClientId().then(clientId => {
      if (!clientId || !live) return
      return loadGsi().then(google => {
        if (!live || !ref.current) return
        google.accounts.id.initialize({
          client_id: clientId,
          callback: res => handler.current(res.credential),
          ux_mode: 'popup',
          context: 'signin',
        })
        google.accounts.id.renderButton(ref.current, {
          theme: 'outline', size: 'large', shape: 'pill', text, locale: 'id',
          width: Math.min(ref.current.offsetWidth || 320, 400),
        })
        setShown(true)
      })
    }).catch(() => {})
    return () => { live = false }
  }, [text])

  return <div ref={ref} className="auth-google" data-shown={shown || undefined} />
}

// Login / register: exchanges the token for a session and routes the couple on.
export default function GoogleButton({ text, onError }) {
  const navigate = useNavigate()
  async function signIn(credential) {
    try {
      const { data } = await api.post('/auth/google/', { credential, utm: storedUtm() })
      const { data: me } = await api.get('/auth/me/')
      navigate(data.created || me.needs_whatsapp || !me.invitations?.length ? '/onboarding' : '/my')
    } catch (err) {
      onError?.(err.response?.data?.detail || 'Masuk dengan Google gagal. Coba lagi.')
    }
  }
  return (
    <>
      <GoogleIdButton onCredential={signIn} text={text} />
      <div className="auth-or" aria-hidden="true"><span>atau</span></div>
    </>
  )
}
