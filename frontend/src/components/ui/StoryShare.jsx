import { useEffect, useState } from 'react'
import api from '../../api/client.js'

// The Instagram-story card (backend story.py), drawn on the theme's portrait cover.
// The image is fetched as soon as the button shows: a phone's share sheet only opens
// from a tap, and a tap that first waits on the network loses that right (Safari).
// Packs without a card answer 404 and the button never appears.
export function useStoryCard(slug, kind) {
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!slug) return undefined
    let objectUrl = ''
    let live = true
    api.get(`/invitations/${slug}/story/${kind}.jpg`, { responseType: 'blob' })
      .then(({ data }) => {
        if (!live) return
        objectUrl = URL.createObjectURL(data)
        setFile(new File([data], `vowvella-${slug}-${kind}.jpg`, { type: 'image/jpeg' }))
        setUrl(objectUrl)
      })
      .catch(() => {})
    return () => {
      live = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [slug, kind])
  return { file, url }
}

// Share sheet where the browser can pass files (phones), else a download.
export async function shareStoryFile(file, url) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelled'
    }
  }
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  return 'downloaded'
}

export default function StoryShare({ slug, kind, label, hint, className = 'story-share-btn' }) {
  const { file, url } = useStoryCard(slug, kind)
  if (!file) return null
  return (
    <div className="story-share">
      <button type="button" className={className} onClick={() => shareStoryFile(file, url)}>{label}</button>
      {hint && <p className="story-share-hint">{hint}</p>}
    </div>
  )
}
