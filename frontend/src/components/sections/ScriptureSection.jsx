import { useCopy } from '../../copy/CopyContext.jsx'
import { scriptureFor } from '../../copy/copy.js'

// The couple's own verse, or their variant's default, or nothing. Scripture
// text only ever comes from scripture.json (verbatim from its named source) or
// from the couple's own wording, rendered as text.
export default function ScriptureSection() {
  const { invitation } = useCopy()
  const scripture = scriptureFor(invitation)
  // The Tanzil credit for Quran text is in the site footer (SiteChrome.jsx).
  if (!scripture) return null
  return (
    <section className="scripture-section">
      {scripture.arabic && <p className="scripture-arabic" lang="ar" dir="rtl">{scripture.arabic}</p>}
      {scripture.text && <blockquote className="scripture-text">{scripture.text}</blockquote>}
      {scripture.ref && <p className="scripture-ref">{scripture.ref}</p>}
    </section>
  )
}

