import { motion } from 'framer-motion'
import { formatDateOnly } from '../../utils/dates.js'
import SectionTitle from './SectionTitle.jsx'
import { useCopy } from '../../copy/CopyContext.jsx'
import ResponsiveImg from '../ui/ResponsiveImg.jsx'

export default function StorySection({ stories }) {
  const { t } = useCopy()

  if (!stories || stories.length === 0) return null
  return (
    <section className="story-section">
      <SectionTitle>{t('story.title')}</SectionTitle>
      <div className="story-timeline">
        {stories.map((story, index) => (
          <motion.div
            key={story.id}
            className={`story-item ${index % 2 === 0 ? 'story-left' : 'story-right'}`}
            initial={{ opacity: 0, x: index % 2 === 0 ? -40 : 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: index * 0.1 }}
          >
            <div className="story-dot" />
            <div className="story-content">
              {/* An optional photo per moment, above its date and title. */}
              {story.photo && (
                <ResponsiveImg className="story-photo" src={story.photo} meta={story.photo_meta}
                  sizes="(min-width: 720px) 340px, 80vw" alt={story.title} loading="lazy" />
              )}
              {story.date && (
                <p className="story-date">
                  {formatDateOnly(story.date, { month: 'long', year: 'numeric' })}
                </p>
              )}
              <h3 className="story-title">{story.title}</h3>
              <p className="story-description">{story.description}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
