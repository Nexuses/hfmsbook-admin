import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { resolveAudiobookSection, type AudiobookPreviewData } from '@/data/audiobook'
import type { CmsBlock } from '@/lib/cms/types'

type PlayerContext = {
  /** Preview-player content when the hero shows the player under the cover; otherwise null. */
  heroPlayer: AudiobookPreviewData | null
  editing: boolean
}

const Ctx = createContext<PlayerContext>({ heroPlayer: null, editing: false })

/**
 * The free-preview player sits under the book cover in the hero. Its content (audio, title...)
 * still comes from the "Audiobook: free preview" block, so there is one place to edit it. The hero
 * checkbox "Show the player under the cover" turns this off, and the preview block then renders
 * as its own section again.
 */
export function AudiobookPlayerProvider({
  layout,
  editing = false,
  children,
}: {
  layout: CmsBlock[]
  editing?: boolean
  children: ReactNode
}) {
  const value = useMemo<PlayerContext>(() => {
    const hero = layout.find((b) => b.blockType === 'audiobookHero' && b.enabled)
    const preview = layout.find((b) => b.blockType === 'audiobookPreview' && b.enabled)
    if (!hero || !preview || hero.data?.showPlayer === false) return { heroPlayer: null, editing }
    return { heroPlayer: resolveAudiobookSection('audiobookPreview', preview.data), editing }
  }, [layout, editing])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAudiobookPlayer() {
  return useContext(Ctx)
}
