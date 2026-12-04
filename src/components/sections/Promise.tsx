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
  const eyebrow = cmsData?.eyebrow?.trim() || 'The Humans First Promise'
  const titleLead = cmsData?.titleLead?.trim() || 'Help people believe'
  const titleHighlight =
    cmsData?.titleHighlight?.trim() || 'they are capable of more than they think.'
  const body =
    cmsData?.body?.trim() ||
    'A student. A colleague. A child. A stranger. You do not have to tell them about the movement. You do not have to tell them about the book. Just help them see themselves a little differently.'
  const videoUrl = cmsData?.videoUrl?.trim() || ASSETS.promiseVideo

  return (
    <section className="promise post-scroll-reveal" id="promise">
      <video className="promise-video" autoPlay muted loop playsInline preload="auto" key={videoUrl}>
        <source src={videoUrl} type="video/mp4" />
      </video>
      <div className="promise-overlay" />
      <div className="wrap">
        <p className="eyebrow reveal reveal-from-bottom">{eyebrow}</p>
        <h2 className="display reveal reveal-from-bottom promise-title" style={revealDelay(70)}>
          <span className="heading-lead">{titleLead}</span>
          <span className="hand-highlight">{titleHighlight}</span>
        </h2>
        <p className="reveal reveal-from-bottom" style={revealDelay(140)}>
          {body}
        </p>
      </div>
    </section>
  )
}
