import { CmsPageRenderer } from '@/components/cms/BlockRenderer'
import { BookAnimation } from '@/components/sections/BookAnimation'
import { Cities } from '@/components/sections/Cities'
import { CityEvents } from '@/components/sections/CityEvents'
import { LitFestsA, LitFestsB } from '@/components/sections/LitFests'
import { Hero } from '@/components/sections/Hero'
import { Manifesto } from '@/components/sections/Manifesto'
import { Mosaic } from '@/components/sections/Mosaic'
import { Promise } from '@/components/sections/Promise'
import { Testimonials } from '@/components/sections/Testimonials'
import { AuthorHero } from '@/components/sections/AuthorHero'
import { WallWidget } from '@/components/sections/WallWidget'
import { Conversation } from '@/components/sections/dormant/Conversation'
import { Experience } from '@/components/sections/dormant/Experience'
import { Faq } from '@/components/sections/dormant/Faq'
import { Movement } from '@/components/sections/dormant/Movement'
import { Sparks } from '@/components/sections/dormant/Sparks'
import { Truth } from '@/components/sections/dormant/Truth'
import { WallIframe } from '@/components/sections/dormant/WallIframe'
import { buildDefaultLitFestsData } from '@/data/litFests'
import { FEATURES } from '@/data/site'
import type { CmsBlock } from '@/lib/cms/types'

function StaticHomeFallback() {
  return (
    <>
      <Hero />
      <BookAnimation />
      {FEATURES.movement && <Movement />}
      {FEATURES.truth && <Truth />}
      {FEATURES.conversation && <Conversation />}
      {FEATURES.manifesto ? <Manifesto /> : null}
      {FEATURES.sparks && <Sparks />}
      {FEATURES.experience && <Experience />}
      <Cities />
      <LitFestsA />
      <LitFestsB />
      <CityEvents />
      <AuthorHero />
      <Mosaic />
      {FEATURES.wallIframe && <WallIframe />}
      {FEATURES.faq && <Faq />}
      <WallWidget />
      {FEATURES.testimonials && <Testimonials />}
      <Promise />
    </>
  )
}

/**
 * Saved CMS layouts predate the literature festival blocks. When a layout has neither,
 * insert them just above the World Tour (cityEvents) block so they appear without re-seeding.
 */
function withLitFests(layout: CmsBlock[]): CmsBlock[] {
  if (layout.some((b) => b.blockType === 'litFestsA' || b.blockType === 'litFestsB')) return layout
  const at = layout.findIndex((b) => b.blockType === 'cityEvents')
  if (at < 0) return layout
  const data = buildDefaultLitFestsData() as unknown as Record<string, unknown>
  const make = (blockType: 'litFestsA' | 'litFestsB', label: string): CmsBlock => ({
    id: `auto_${blockType}`,
    blockType,
    label,
    enabled: true,
    data: structuredClone(data),
  })
  return [
    ...layout.slice(0, at),
    make('litFestsA', 'Literature festivals (stacked cards)'),
    make('litFestsB', 'Literature festivals (ticket rows)'),
    ...layout.slice(at),
  ]
}

export function HomePage({ layout }: { layout?: CmsBlock[] | null }) {
  return (
    <main id="top">
      {layout?.length ? <CmsPageRenderer layout={withLitFests(layout)} /> : <StaticHomeFallback />}
    </main>
  )
}
