import { cmsPick, hasCmsText } from '../../lib/cms/cmsText'
import { ASSETS } from '../../data/site'
import { revealDelay } from '../../utils/reveal'

export type PromiseCmsData = {
  eyebrow?: string
  titleLead?: string
  titleHighlight?: string
  body?: string
  videoUrl?: string
}

export function Promise({ cmsData }: { cmsData?: PromiseCmsData } = {}) {
  const data = (cmsData || {}) as Record<string, unknown>
  const eyebrow = cmsPick(data, 'eyebrow', 'The Humans First Promise')
  const titleLead = cmsPick(data, 'titleLead', 'Help people believe')
  const titleHighlight = cmsPick(
    data,
    'titleHighlight',
    'they are capable of more than they think.',
  )
  const body = cmsPick(
    data,
    'body',
    'A student. A colleague. A child. A stranger. You do not have to tell them about the movement. You do not have to tell them about the book. Just help them see themselves a little differently.',
  )
  const videoUrl = cmsPick(data, 'videoUrl', ASSETS.promiseVideo)
  const showTitle = hasCmsText(titleLead, titleHighlight)

  return (
    <section className="promise post-scroll-reveal" id="promise">
      <video className="promise-video" autoPlay muted loop playsInline preload="auto" key={videoUrl}>
        <source src={videoUrl} type="video/mp4" />
      </video>
      <div className="promise-overlay" />
      <div className="wrap">
        {eyebrow ? (
          <p className="eyebrow reveal reveal-from-bottom" data-cms-path="eyebrow">
            {eyebrow}
          </p>
        ) : null}
        {showTitle ? (
          <h2 className="display reveal reveal-from-bottom promise-title" style={revealDelay(70)}>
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
        ) : null}
        {body ? (
          <p className="reveal reveal-from-bottom" style={revealDelay(140)} data-cms-path="body">
            {body}
          </p>
        ) : null}
      </div>
    </section>
  )
}
