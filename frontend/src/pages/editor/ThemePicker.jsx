import { useMemo, useState } from 'react'
import { Icon } from '../../brand/icons.jsx'
import { selectableThemes, themeName } from '../../themes/registry.js'

// The painted themes are what couples buy, so they pick one by looking at
// it: a grid of the theme previews, filtered by category. The chosen theme
// stays in the first rows; the rest open with "Lihat semua".

const FIRST = 8

export default function ThemePicker({ value, original, onChange }) {
  const themes = selectableThemes()
  const categories = useMemo(() => [...new Set(themes.map(t => t.category).filter(Boolean))], [themes])
  const [category, setCategory] = useState('')
  const [all, setAll] = useState(false)
  // A retired theme stays selected (and kept on save) but isn't offered to switch back to.
  const retired = !themes.some(t => t.id === original) ? original : null

  const shown = themes.filter(t => !category || t.category === category)
  // Keep the chosen theme visible in the folded list.
  const ordered = [...shown.filter(t => t.id === value), ...shown.filter(t => t.id !== value)]
  const list = all || category ? shown : ordered.slice(0, FIRST)
  const hidden = shown.length - list.length

  return (
    <div className="ed-field">
      <span className="ed-label" id="set-theme-label">Tema</span>
      <div className="ed-chips" role="group" aria-label="Kategori tema">
        {['', ...categories].map(c => (
          <button key={c || 'all'} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>{c || 'Semua'}</button>
        ))}
      </div>
      <div className="ed-themes" role="radiogroup" aria-labelledby="set-theme-label">
        {retired && (
          <button type="button" role="radio" aria-checked={value === retired} className="ed-theme retired" onClick={() => onChange(retired)}>
            <span className="ed-theme-img" />
            <span className="ed-theme-name">{themeName(retired)}<small>Tema lama</small></span>
          </button>
        )}
        {list.map(t => (
          <button key={t.id} type="button" role="radio" aria-checked={value === t.id} aria-label={t.name}
            className="ed-theme" onClick={() => onChange(t.id)}>
            <span className="ed-theme-img" style={{ background: t.swatch }}>
              {t.previewImage && <img src={t.previewImage} alt="" loading="lazy" decoding="async" />}
              {value === t.id && <span className="ed-theme-check">{Icon.check}</span>}
            </span>
            <span className="ed-theme-name">{t.name}<small>{t.category}</small></span>
          </button>
        ))}
      </div>
      {hidden > 0 && (
        <button type="button" className="ed-voucher-toggle ed-themes-more" onClick={() => setAll(true)}>Lihat semua {shown.length} tema</button>
      )}
    </div>
  )
}
