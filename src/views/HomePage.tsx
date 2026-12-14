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
import { withLitFests } from '@/lib/cms/litFestsInject'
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

export function HomePage({ layout }: { layout?: CmsBlock[] | null }) {
  return (
    <main id="top">
      {layout?.length ? <CmsPageRenderer layout={withLitFests(layout)} /> : <StaticHomeFallback />}
    </main>
  )
}
