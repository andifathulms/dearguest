import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { selectableThemes } from '../themes/registry.js'
import { chosenTheme } from '../utils/themeChoice.js'
import Logo from './Logo.jsx'
import './brand.css'
import './AuthShell.css'

const COVERS = selectableThemes().filter(t => t.previewImage)
// Phones get a short night band instead of the stage: two covers fanned behind the sheet.
const FAN = ['sage', 'javanese'].map(id => COVERS.find(t => t.id === id)).filter(Boolean)

// Login, register, password reset and onboarding: the form on porcelain, and
// on wide screens a slowly changing cover on the dark stage beside it, so even
// signing in reminds the couple what they're making. If they picked a theme on
// /tema/:id, that cover is shown first. A page where the couple picks a theme
// (onboarding) passes it as `theme`: that cover then stays, following their choice.
export default function AuthShell({ children, wide = false, theme }) {
  const [i, setI] = useState(() => {
    const picked = chosenTheme(COVERS.map(t => t.id))
    return Math.max(0, COVERS.findIndex(t => t.id === picked))
  })
  useEffect(() => {
    if (theme || COVERS.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI(n => (n + 1) % COVERS.length), 5000)
    return () => clearInterval(t)
  }, [theme])
  const cover = COVERS.find(t => t.id === theme) || COVERS[i]

  return (
    <div className={`dg auth ${wide ? 'auth-is-wide' : ''}`}>
      <aside className="auth-art dg-dark" aria-hidden="true">
        <Link to="/" className="dg-brand" tabIndex={-1}><Logo /></Link>
        {cover && (
          <div className="auth-art-phone dg-phone">
            <img key={cover.id} src={cover.previewImage} alt="" className="auth-art-img" />
          </div>
        )}
        {cover && <p className="auth-art-cap">Tema <b>{cover.name}</b> · {cover.category}</p>}
      </aside>
      <div className="auth-band dg-dark" aria-hidden="true">
        <Link to="/" className="dg-brand" tabIndex={-1}><Logo /></Link>
        <div className="auth-fan">
          {FAN.map((t, n) => <img key={t.id} src={t.previewImage} alt="" style={{ '--n': n }} />)}
        </div>
      </div>
      <main className="auth-main">
        <Link to="/" className="dg-brand auth-mobile-brand"><Logo /></Link>
        {children}
      </main>
    </div>
  )
}
