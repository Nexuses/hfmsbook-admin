import {
  CITIES_HEADING,
  ORDERED_CITIES,
  type City,
} from '../../data/cities'
import { cmsHeadingPick, hasCmsText } from '../../lib/cms/cmsText'
import { CitiesPerspectiveGallery } from './CitiesPerspectiveGallery'

type CitiesCmsData = {
  heading?: {
    titleLead?: string
    titleHighlight?: string
    subtitle?: string
  }
  cities?: City[]
}

const LEGACY_CITIES_HEADING = {
  titleLead: 'Meet Vineet Nayar in your city',
  titleHighlight: 'to join the movement',
  subtitle: 'No Entry Fee. Invitation Only.',
} as const

function resolveCitiesHeadingField(
  headingData: Record<string, unknown>,
  key: 'titleLead' | 'titleHighlight' | 'subtitle',
) {
  const value = cmsHeadingPick(headingData, key, CITIES_HEADING[key])
  if (value === LEGACY_CITIES_HEADING[key]) return CITIES_HEADING[key]
  if (key === 'subtitle' && /no entry fee|invitation only/i.test(value)) return ''
  return value
}

export function Cities({ cmsData }: { cmsData?: CitiesCmsData } = {}) {
  const headingData = (cmsData?.heading || {}) as Record<string, unknown>
  const titleLead = resolveCitiesHeadingField(headingData, 'titleLead')
  const titleHighlight = resolveCitiesHeadingField(headingData, 'titleHighlight')
  const subtitle = resolveCitiesHeadingField(headingData, 'subtitle')
  const showTitle = hasCmsText(titleLead, titleHighlight)
  const cities = Array.isArray(cmsData?.cities) ? cmsData.cities : ORDERED_CITIES

  return (
    <section className="section cities-section post-scroll-reveal" id="cities-cards">
      <div className="wrap">
        <div className="cities-head reveal reveal-from-bottom">
          {showTitle ? (
            <h2 className="display">
              {titleLead ? (
                <span className="heading-lead" data-cms-path="heading.titleLead">
                  {(() => {
                    const name = 'Vineet Nayar'
                    if (!titleLead.includes(name)) return titleLead
                    const parts = titleLead.split(name)
                    return (
                      <>
                        {parts[0]}
                        <span className="name-highlight">{name}</span>
                        {parts[1]}
                      </>
                    )
                  })()}
                </span>
              ) : null}
              {titleHighlight ? (
                <span className="hand-highlight" data-cms-path="heading.titleHighlight">
                  {titleHighlight}
                </span>
              ) : null}
            </h2>
          ) : null}
          {subtitle ? (
            <p className="cities-head-note" data-cms-path="heading.subtitle">
              {subtitle}
            </p>
          ) : null}
        </div>

      </div>

      <div className="cities-gallery-bleed reveal reveal-from-bottom">
        <CitiesPerspectiveGallery cities={cities} />
      </div>
    </section>
  )
}
