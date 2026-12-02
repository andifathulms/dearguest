import { PAIRING_GROUPS, pairingCaption, pairingFont } from '../../fonts/pairings.js'

// "Font nama & judul": the couple's own names, set in each pairing, beside a sample
// heading in its title face, so they pick by how *their* names look. The first
// choice keeps the theme's own fonts. The live preview beside the form switches at
// once (the choice rides in the draft), and it autosaves like the other fields.
export default function FontPicker({ value, onChange, names }) {
  const sample = names || 'Andini & Bagus'
  return (
    <div className="ed-field ed-fonts">
      <span className="ed-label-like" id="font-picker-label">Font nama &amp; judul</span>
      <p className="ed-hint">Untuk nama mempelai di sampul dan judul tiap bagian. Teks lain tetap memakai font tema.</p>
      <div role="radiogroup" aria-labelledby="font-picker-label">
        <button type="button" role="radio" aria-checked={!value} className={`ed-font${!value ? ' on' : ''}`} onClick={() => onChange('')}>
          <span className="ed-font-names ed-font-theme">{sample}</span>
          <span className="ed-font-cap"><strong>Sesuai tema</strong> · font bawaan lukisannya</span>
        </button>
        {PAIRING_GROUPS.map(group => (
          <div key={group.label} className="ed-font-group">
            <p className="ed-font-group-label">{group.label}</p>
            <div className="ed-font-grid">
              {group.items.map(p => (
                <button key={p.id} type="button" role="radio" aria-checked={value === p.id}
                  className={`ed-font${value === p.id ? ' on' : ''}`} onClick={() => onChange(p.id)}>
                  <span className="ed-font-names" style={{ fontFamily: pairingFont(p, 'names') }}>{sample}</span>
                  <span className="ed-font-title" style={{ fontFamily: pairingFont(p, 'titles') }}>Rangkaian Acara</span>
                  <span className="ed-font-cap"><strong>{p.name}</strong> · {pairingCaption(p)}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
