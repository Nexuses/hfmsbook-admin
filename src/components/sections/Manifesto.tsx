import { useState } from 'react'
import { MANIFESTO_LINES } from '../../data/manifesto'

export type ManifestoCmsData = {
  eyebrow?: string
  titleLead?: string
  titleHighlight?: string
  lines?: Array<{
    id?: string
    title?: string
    subtitle?: string
  }>
}

export function Manifesto({ cmsData }: { cmsData?: ManifestoCmsData } = {}) {
  const [activeIndex, setActiveIndex] = useState(0)
  const eyebrow = cmsData?.eyebrow?.trim() || 'This is not a book launch'
  const titleLead = cmsData?.titleLead?.trim() || 'What we refuse to give up'
  const titleHighlight = cmsData?.titleHighlight?.trim() || 'in the age of AI.'
  const lines = Array.isArray(cmsData?.lines)
    ? cmsData.lines.map((line) => ({
        title: line.title || '',
        subtitle: line.subtitle || '',
      }))
    : MANIFESTO_LINES

  return (
    <section className="section manifesto" id="manifesto">
      <div className="wrap manifesto-wrap">
        <p className="eyebrow reveal">{eyebrow}</p>
        <h2 className="display reveal manifesto-title">
          <span className="heading-lead">{titleLead}</span>
          <span className="hand-highlight">{titleHighlight}</span>
        </h2>
        <div className="manifesto-lines" data-manifesto>
          {lines.map((line, index) => (
            <button
              key={`${line.title}-${index}`}
              type="button"
              className={`manifesto-line reveal${index === activeIndex ? ' active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
            >
              <h4>{line.title}</h4>
              <em>{line.subtitle}</em>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
