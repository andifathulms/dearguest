import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../../api/client.js'
import SectionTitle from './SectionTitle.jsx'
import { useCopy } from '../../copy/CopyContext.jsx'
import { useGuest } from '../../copy/GuestContext.jsx'

export default function RSVPForm({ slug }) {
  const [searchParams] = useSearchParams()
  // A personal link's guest (from the couple's list), resolved by InvitationPage.
  const guest = useGuest()
  const [form, setForm] = useState({
    guest_name: searchParams.get('to') || '',
    whatsapp: '',
    attending: true,
    pax: 1,
    wishes: '',
  })
  const [result, setResult] = useState(null)   // { updated, wish_status } once sent
  const { t, invitation } = useCopy()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  // A personal link may cap how many people the invitation is for.
  // The guest's own limit (personal link), else the couple's default (2 unless changed).
  const maxPax = guest?.maxPax || invitation?.default_max_pax || 2
  const guestCode = guest?.code || ''

  useEffect(() => {
    if (!guest) return
    setForm(f => ({ ...f, guest_name: guest.name, pax: Math.min(f.pax, guest.maxPax) }))
  }, [guest])

  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
  }

  function setAttending(val) {
    setForm(f => ({ ...f, attending: val }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.guest_name.trim()) {
      setError(t('rsvp.nameRequired'))
      return
    }
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post(`/invitations/${slug}/rsvp/`, {
        ...form,
        pax: form.attending ? parseInt(form.pax, 10) : 1,
        guest_code: guestCode,
      })
      setResult(data)
    } catch (err) {
      const data = err.response?.data || {}
      setError(data.detail || data.pax?.[0] || t('rsvp.failed'))
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    return (
      <section className="rsvp-section">
        <motion.div
          className="rsvp-success"
          role="status"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <p>{t(result.updated ? 'rsvp.updated' : 'rsvp.thanks')}</p>
          {result.wish_status === 'pending' && <p className="rsvp-pending">{t('wishes.pending')}</p>}
        </motion.div>
      </section>
    )
  }

  return (
    <motion.section
      className="rsvp-section"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
    >
      <SectionTitle>{t('rsvp.title')}</SectionTitle>
      <form className="rsvp-form" onSubmit={handleSubmit}>
        <input
          className="rsvp-input"
          name="guest_name"
          placeholder={t('rsvp.name')}
          aria-label="Nama lengkap"
          value={form.guest_name}
          onChange={handleChange}
          required
        />
        <input
          className="rsvp-input"
          name="whatsapp"
          placeholder={t('rsvp.whatsapp')}
          aria-label="Nomor WhatsApp"
          value={form.whatsapp}
          onChange={handleChange}
        />
        <div className="rsvp-attending-toggle">
          <button
            type="button"
            className={`rsvp-toggle-btn ${form.attending ? 'active' : ''}`}
            onClick={() => setAttending(true)}
          >
            {t('rsvp.attending')}
          </button>
          <button
            type="button"
            className={`rsvp-toggle-btn ${!form.attending ? 'active' : ''}`}
            onClick={() => setAttending(false)}
          >
            {t('rsvp.notAttending')}
          </button>
        </div>
        {form.attending && (
          <div className="rsvp-pax">
            <label className="rsvp-pax-label">{t('rsvp.pax')}</label>
            {/* A list, not a number box: a guest can't type past the limit. */}
            <select
              className="rsvp-input"
              name="pax"
              aria-label="Jumlah tamu"
              value={form.pax}
              onChange={handleChange}
            >
              {Array.from({ length: maxPax }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
            </select>
            {maxPax < 10 && <p className="rsvp-pax-limit">{t('rsvp.paxLimit', { max: maxPax })}</p>}
          </div>
        )}
        <textarea
          className="rsvp-textarea"
          name="wishes"
          placeholder={t('rsvp.wishes')}
          aria-label="Doa dan ucapan"
          rows="4"
          value={form.wishes}
          onChange={handleChange}
        />
        {error && <p className="rsvp-error">{error}</p>}
        <button className="rsvp-submit" type="submit" disabled={loading}>
          {loading ? t('rsvp.sending') : t('rsvp.submit')}
        </button>
      </form>
    </motion.section>
  )
}
