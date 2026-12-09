import {
  resolveAudiobookSection,
  splitLegacyAudiobookData,
  AUDIOBOOK_PAGE_SECTIONS,
  type AudiobookBlockType,
} from '@/data/audiobook'
import { AskVineet } from './AskVineet'
import { AudiobookCta } from './AudiobookCta'
import { AudiobookHero } from './AudiobookHero'
import { AuthorNote } from './AuthorNote'
import { JoinCommunity } from './JoinCommunity'
import { PreviewPlayer } from './PreviewPlayer'
import { ThinkSection } from './ThinkSection'

type SectionProps = { cmsData?: Record<string, unknown> | null }

/* One CMS block per section of the Audiobook page. Each is wrapped in .ab-root, which scopes the
   page's styles, so the sections work in any order and on any page. */

export function AudiobookHeroBlock({ cmsData }: SectionProps) {
  return (
    <div className="ab-root">
      <AudiobookHero data={resolveAudiobookSection('audiobookHero', cmsData)} />
    </div>
  )
}

export function AudiobookPreviewBlock({ cmsData }: SectionProps) {
  return (
    <div className="ab-root">
      <PreviewPlayer data={resolveAudiobookSection('audiobookPreview', cmsData)} />
    </div>
  )
}

export function AudiobookThinkBlock({ cmsData }: SectionProps) {
  return (
    <div className="ab-root">
      <ThinkSection data={resolveAudiobookSection('audiobookThink', cmsData)} />
    </div>
  )
}

export function AudiobookAskBlock({ cmsData }: SectionProps) {
  return (
    <div className="ab-root">
      <AskVineet data={resolveAudiobookSection('audiobookAsk', cmsData)} />
    </div>
  )
}

export function AudiobookNoteBlock({ cmsData }: SectionProps) {
  return (
    <div className="ab-root">
      <AuthorNote data={resolveAudiobookSection('audiobookNote', cmsData)} />
    </div>
  )
}

export function AudiobookJoinBlock({ cmsData }: SectionProps) {
  return (
    <div className="ab-root">
      <JoinCommunity data={resolveAudiobookSection('audiobookJoin', cmsData)} />
    </div>
  )
}

export function AudiobookCtaBlock({ cmsData }: SectionProps) {
  return (
    <div className="ab-root">
      <AudiobookCta data={resolveAudiobookSection('audiobookCta', cmsData)} />
    </div>
  )
}

export function renderAudiobookBlock(type: AudiobookBlockType, cmsData?: Record<string, unknown> | null) {
  switch (type) {
    case 'audiobookHero':
      return <AudiobookHeroBlock cmsData={cmsData} />
    case 'audiobookPreview':
      return <AudiobookPreviewBlock cmsData={cmsData} />
    case 'audiobookThink':
      return <AudiobookThinkBlock cmsData={cmsData} />
    case 'audiobookAsk':
      return <AudiobookAskBlock cmsData={cmsData} />
    case 'audiobookNote':
      return <AudiobookNoteBlock cmsData={cmsData} />
    case 'audiobookJoin':
      return <AudiobookJoinBlock cmsData={cmsData} />
    case 'audiobookCta':
      return <AudiobookCtaBlock cmsData={cmsData} />
    default:
      return null
  }
}

/** The old single "Audiobook page" block: draws all sections from its one saved data object. */
export function AudiobookLegacyBlock({ cmsData }: SectionProps) {
  const parts = splitLegacyAudiobookData(cmsData)
  return <>{AUDIOBOOK_PAGE_SECTIONS.map((type) => <div key={type}>{renderAudiobookBlock(type, parts[type])}</div>)}</>
}
