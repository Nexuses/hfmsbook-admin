import {
  AUTHOR_HERO_BODY,
  AUTHOR_HERO_HEADING,
  AUTHOR_HERO_QUOTE,
  AUTHOR_PORTRAIT_URL,
  AUTHOR_SIGNATURE_INVERTED_URL,
} from '../../data/authorHero'
import { cmsPick, hasCmsText } from '../../lib/cms/cmsText'
import { ASSETS } from '../../data/site'
import { revealDelay } from '../../utils/reveal'

export type AuthorHeroCmsData = {
  titleLead?: string
  titleHighlight?: string
  body?: string[]
  quote?: string
  portraitUrl?: string
  signatureUrl?: string
}

export function AuthorHero({ cmsData }: { cmsData?: AuthorHeroCmsData } = {}) {
  const data = (cmsData || {}) as Record<string, unknown>
  const titleLead = cmsPick(data, 'titleLead', AUTHOR_HERO_HEADING.titleLead)
  const titleHighlight = cmsPick(data, 'titleHighlight', AUTHOR_HERO_HEADING.titleHighlight)
  const body = Array.isArray(cmsData?.body) ? cmsData.body : [...AUTHOR_HERO_BODY]
  const quote = cmsPick(data, 'quote', AUTHOR_HERO_QUOTE)
  const portraitUrl = cmsPick(data, 'portraitUrl', AUTHOR_PORTRAIT_URL)
  const signatureUrl = cmsPick(data, 'signatureUrl', AUTHOR_SIGNATURE_INVERTED_URL)
  const showTitle = hasCmsText(titleLead, titleHighlight)

  return (
    <section className="ah-hero post-scroll-reveal" id="author-hero" aria-labelledby="author-hero-heading">
      <div className="ah-hero-grid">
        <div className="ah-left">
          {showTitle ? (
            <h2 className="ah-headline reveal reveal-from-bottom" id="author-hero-heading">
              {titleLead ? (
                <span className="heading-lead" data-cms-path="titleLead">
                  {titleLead}
                </span>
              ) : null}
              {titleHighlight ? (
                <span className="hand-highlight" data-cms-path="titleHighlight">
                  {titleHighlight}
                </span>
              ) : null}
            </h2>
          ) : (
            <h2 className="sr-only" id="author-hero-heading">
              Author
            </h2>
          )}

          <div className="ah-body reveal reveal-from-bottom" style={revealDelay(70)}>
            {body.map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 24)}`} data-cms-path={`body.${index}`}>
                {paragraph}
              </p>
            ))}
          </div>

          {quote ? (
            <p className="ah-quote reveal reveal-from-bottom" style={revealDelay(140)} data-cms-path="quote">
              {quote}
            </p>
          ) : null}

          {signatureUrl ? (
            <div className="ah-sig reveal reveal-from-bottom" style={revealDelay(180)}>
              <img className="ah-sig-img" src={signatureUrl} alt="Vineet Nayar signature" />
            </div>
          ) : null}
        </div>

        <div className="ah-right">
          <div className="ah-shape" aria-hidden="true" />
          {portraitUrl ? (
            <img
              className="ah-portrait reveal reveal-from-left"
              src={portraitUrl}
              alt="Vineet Nayar on stage"
              loading="lazy"
              style={revealDelay(60)}
              onError={(event) => {
                event.currentTarget.src = ASSETS.avatar
              }}
            />
          ) : null}
        </div>
      </div>
    </section>
  )
}
