import { useState } from 'react'
import { cmsPick, hasCmsText } from '../../lib/cms/cmsText'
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
  const data = (cmsData || {}) as Record<string, unknown>
  const eyebrow = cmsPick(data, 'eyebrow', 'This is not a book launch')
  const titleLead = cmsPick(data, 'titleLead', 'What we refuse to give up')
  const titleHighlight = cmsPick(data, 'titleHighlight', 'in the age of AI.')
  const lines = Array.isArray(cmsData?.lines)
    ? cmsData.lines.map((line) => ({
        title: line.title || '',
        subtitle: line.subtitle || '',
      }))
    : MANIFESTO_LINES
  const showTitle = hasCmsText(titleLead, titleHighlight)

  return (
    <section className="section manifesto" id="manifesto">
      <div className="wrap manifesto-wrap">
        {eyebrow ? (
          <p className="eyebrow reveal" data-cms-path="eyebrow">
            {eyebrow}
          </p>
        ) : null}
        {showTitle ? (
          <h2 className="display reveal manifesto-title">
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
        <div className="manifesto-lines" data-manifesto>
          {lines.map((line, index) => (
            <button
              key={`${line.title}-${index}`}
              type="button"
              className={`manifesto-line reveal${index === activeIndex ? ' active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
            >
              <h4 data-cms-path={`lines.${index}.title`}>{line.title}</h4>
              <em data-cms-path={`lines.${index}.subtitle`}>{line.subtitle}</em>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
