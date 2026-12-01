import { useCopy } from '../../../copy/CopyContext.jsx'
import { blessingFor, scriptureFor } from '../../../copy/copy.js'
import { QuranCredit } from '../../../components/sections/ScriptureSection.jsx'
import Logo from '../../../brand/Logo.jsx'

// The invitation's last strip, in the pack's accent (variants.css): the Tanzil
// credit whenever Quran text is shown (its licence, shared/copy/SOURCES.md), and
// "Dibuat dengan Vowvella" unless the plan hides it. Nothing when neither applies.
export default function PageFooter({ watermark, href }) {
  const { t, invitation, variant } = useCopy()
  const quran = Boolean(blessingFor(variant) || scriptureFor(invitation)?.quran)
  if (!watermark && !quran) return null
  return (
    <footer className="watermark-footer pk-made-by">
      {quran && <QuranCredit t={t} className="quran-credit-footer" />}
      {watermark && (
        <a href={href} aria-label="Dibuat dengan Vowvella">
          <span aria-hidden="true">Dibuat dengan</span>
          <Logo className="pk-made-by-logo" title="" />
        </a>
      )}
    </footer>
  )
}
