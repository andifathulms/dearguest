import Logo from '../../../brand/Logo.jsx'

// The invitation's last strip, in the pack's accent (variants.css): "Dibuat
// dengan Vowvella", unless the plan hides it. The Tanzil credit for the Quran
// text is in the site footer (SiteChrome.jsx), not on the invitations.
export default function PageFooter({ watermark, href }) {
  if (!watermark) return null
  return (
    <footer className="watermark-footer pk-made-by">
      <a href={href} aria-label="Dibuat dengan Vowvella">
        <span aria-hidden="true">Dibuat dengan</span>
        <Logo className="pk-made-by-logo" title="" />
      </a>
    </footer>
  )
}
