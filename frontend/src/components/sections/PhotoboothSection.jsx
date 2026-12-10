import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../../api/client.js'
import SectionTitle from './SectionTitle.jsx'
import { useCopy } from '../../copy/CopyContext.jsx'
import { layouts } from '../photobooth/compose.js'

// The invitation's Photobooth teaser: the frames fanned out like prints, and a
// link to /<slug>/photobooth (pages/PhotoboothPage.jsx), where guests take the
// photos. The QR card on the tables opens the same page.
export default function PhotoboothSection({ slug }) {
  const { t } = useCopy()
  const [thumbs, setThumbs] = useState([])   // [{ id, url }] in layout order

  useEffect(() => {
    let live = true
    const made = []
    Promise.all(layouts.map(l => api.get(`/invitations/${slug}/photobooth.png?layout=${l.id}&thumb=1`, { responseType: 'blob' })
      .then(({ data }) => { const url = URL.createObjectURL(data); made.push(url); return { id: l.id, url } })
      .catch(() => null)))
      .then(list => { if (live) setThumbs(list.filter(Boolean)) })
    return () => { live = false; made.forEach(url => URL.revokeObjectURL(url)) }
  }, [slug])

  if (!thumbs.length) return null
  return (
    <motion.section
      className="photobooth-section"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
    >
      <SectionTitle>{t('photobooth.title')}</SectionTitle>
      <p className="photobooth-text">{t('photobooth.text')}</p>
      <div className={`photobooth-fan photobooth-fan-${thumbs.length}`} aria-hidden="true">
        {thumbs.map(({ id, url }) => (
          <img key={id} className={`photobooth-print photobooth-print-${id}`} src={url} alt="" width="360" height="640" />
        ))}
      </div>
      <div className="photobooth-actions">
        <Link className="photobooth-btn" to={`/${slug}/photobooth`}>{t('photobooth.open')}</Link>
      </div>
      <p className="photobooth-private">{t('photobooth.private')}</p>
    </motion.section>
  )
}
