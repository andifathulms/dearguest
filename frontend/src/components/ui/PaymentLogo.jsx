// The badge on a gift card: the bank's official logo (backoffice -> Pembayaran ->
// Logo bank, loaded by `manage.py seed_payment_badges`), or, for a bank without
// one, a painted emblem for the kind of account (scripts/build_payment_badges.py).
// No drawn imitations of a bank's mark.

export default function PaymentLogo({ name, logo, type }) {
  if (logo) return <img className="pay-logo-img" src={logo} alt={name || ''} loading="lazy" decoding="async" />
  return <PaymentEmblem kind={FALLBACK[type] || 'bank'} />
}

const FALLBACK = { bank: 'bank', ewallet: 'ewallet', qris: 'qris' }

// bank, ewallet, qris or envelope (the gift-address card).
export function PaymentEmblem({ kind }) {
  return <img className="pay-emblem" src={`/payment/${kind}.webp`} alt="" aria-hidden="true" loading="lazy" decoding="async" />
}
