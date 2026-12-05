import { useState } from 'react'

// YouTube's own thumbnail for a video, best first. A video without an HD one still
// answers maxresdefault, with a 120 px grey placeholder: that counts as missing.
// Used by the live stream card and the gallery's videos.
const THUMBS = ['maxresdefault', 'hqdefault']

export default function YouTubeThumb({ id, className = 'live-thumb' }) {
  const [i, setI] = useState(0)
  if (i >= THUMBS.length) return null
  const next = () => setI(i + 1)
  return (
    <img
      className={className}
      src={`https://i.ytimg.com/vi/${id}/${THUMBS[i]}.jpg`}
      alt=""
      loading="lazy"
      decoding="async"
      onLoad={e => { if (e.currentTarget.naturalWidth <= 120) next() }}
      onError={next}
    />
  )
}
