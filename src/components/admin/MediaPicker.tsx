import { useEffect, useState } from 'react'
import type { CmsMediaKind, CmsMediaPublic } from '@/lib/cms/types'

type MediaPickerProps = {
  open: boolean
  kind?: CmsMediaKind | 'any'
  onClose: () => void
  onSelect: (media: CmsMediaPublic) => void
}

export function MediaPicker({ open, kind = 'any', onClose, onSelect }: MediaPickerProps) {
  const [media, setMedia] = useState<CmsMediaPublic[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch('/api/cms/media')
        const data = (await response.json()) as { media?: CmsMediaPublic[]; error?: string }
        if (!response.ok) {
          if (!cancelled) setError(data.error || 'Unable to load media.')
          return
        }
        const items = data.media || []
        if (!cancelled) {
          setMedia(kind === 'any' ? items : items.filter((item) => item.kind === kind))
        }
      } catch {
        if (!cancelled) setError('Unable to load media.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [open, kind])

  if (!open) return null

  return (
    <div className="cms-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="cms-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Choose media"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cms-modal-head">
          <h3>Media library</h3>
          <button type="button" className="cms-ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>
        {loading ? <p className="cms-help">Loading…</p> : null}
        {error ? <p className="cms-inline-error">{error}</p> : null}
        {!loading && !error && media.length === 0 ? (
          <p className="cms-empty">No media yet. Upload files in the Media section first.</p>
        ) : null}
        <div className="cms-media-grid">
          {media.map((item) => (
            <button
              key={item.id}
              type="button"
              className="cms-media-pick"
              onClick={() => {
                onSelect(item)
                onClose()
              }}
            >
              {item.kind === 'image' ? (
                <img src={item.url} alt={item.alt || item.originalName} />
              ) : item.kind === 'video' ? (
                <video src={item.url} muted />
              ) : (
                <div className="cms-media-file">{item.originalName}</div>
              )}
              <span>{item.originalName}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
