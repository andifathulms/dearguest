import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import SectionTitle from './SectionTitle.jsx'
import { useCopy } from '../../copy/CopyContext.jsx'
import { parseStream, streamPhase } from '../../utils/livestream.js'
import { formatEventDate, formatEventTime } from '../../utils/dates.js'

// "Siaran Langsung": the couple's stream link (Info untuk tamu → Siaran langsung),
// right after the schedule. It says when it starts, shows "Sedang berlangsung" while
// the main event runs, and offers the recording afterwards. A YouTube link shows the
// video's own thumbnail (the couple's poster, "Live in 8 days"…) and plays in place
// only after a tap: no player loads with the page. Others open the app.
// YouTube's thumbnails for a video, best first. A video without an HD one still
// answers maxresdefault, with a 120 px grey placeholder: that counts as missing.
const THUMBS = ['maxresdefault', 'hqdefault']

function Thumbnail({ id }) {
  const [i, setI] = useState(0)
  if (i >= THUMBS.length) return null
  const next = () => setI(i + 1)
  return (
    <img
      className="live-thumb"
      src={`https://i.ytimg.com/vi/${id}/${THUMBS[i]}.jpg`}
      alt=""
      loading="lazy"
      decoding="async"
      onLoad={e => { if (e.currentTarget.naturalWidth <= 120) next() }}
      onError={next}
    />
  )
}

export default function LiveStreamSection({ url, event }) {
  const { t } = useCopy()
  const stream = parseStream(url)
  const [phase, setPhase] = useState(() => streamPhase(event))
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setPhase(streamPhase(event)), 60_000)
    return () => clearInterval(id)
  }, [event])

  if (!stream) return null
  const { platform, youtubeId } = stream
  const after = phase === 'after'
  const label = platform
    ? t(after ? 'livestream.replayOn' : 'livestream.watchOn', { platform })
    : t(after ? 'livestream.replay' : 'livestream.watch')

  return (
    <motion.section
      className="live-section maps-section"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
    >
      <SectionTitle>{t('livestream.title')}</SectionTitle>
      <p className="amplod-desc">{t('livestream.intro')}</p>
      {phase === 'live' && <p className="live-status live"><i aria-hidden="true" />{t('livestream.live')}</p>}
      {phase === 'before' && event?.start && (
        <p className="live-status">{t('livestream.starts', { date: formatEventDate(event.start, event.timezone), time: formatEventTime(event.start, event.timezone) })}</p>
      )}
      {youtubeId && (
        <div className="live-player">
          {playing ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title={t('livestream.title')}
            />
          ) : (
            <button type="button" className="live-play" onClick={() => setPlaying(true)}>
              <Thumbnail id={youtubeId} />
              <span className="live-play-icon" aria-hidden="true" />
              <span>{t('livestream.play')}</span>
            </button>
          )}
        </div>
      )}
      <div className="wa-share">
        <a className={youtubeId ? 'live-open' : 'wa-share-btn'} href={stream.url} target="_blank" rel="noopener noreferrer">
          {label} →
        </a>
      </div>
    </motion.section>
  )
}
