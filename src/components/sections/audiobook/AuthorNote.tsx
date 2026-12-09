import { Fragment } from 'react'
import type { AudiobookData, AudiobookNoteParagraph } from '@/data/audiobook'

function NoteText({ paragraph }: { paragraph: AudiobookNoteParagraph }) {
  const { text, highlight } = paragraph
  const at = highlight ? text.indexOf(highlight) : -1
  if (!highlight || at < 0) return <>{text}</>
  return (
    <Fragment>
      {text.slice(0, at)}
      <mark>{highlight}</mark>
      {text.slice(at + highlight.length)}
    </Fragment>
  )
}

/** "A note from the author": a quote card with the message on the left and the portrait on the right. */
export function AuthorNote({ data }: { data: AudiobookData['note'] }) {
  return (
    <section className="ab-dark ab-note" id="note">
      <div className="ab-wrap">
        <div className="ab-quote-card">
          <span className="ab-quote-mark" aria-hidden="true">
            &ldquo;
          </span>

          {data.photo ? (
            <div className="ab-quote-photo">
              <img src={data.photo} alt={data.photoName} />
            </div>
          ) : null}

          <div className="ab-quote-body">
            <span className="ab-eyebrow" style={{ color: 'var(--yellow)' }}>
              {data.eyebrow}
            </span>
            <h2 className="display">
              {data.headingBefore}
              {data.headingHighlight ? <span className="hand-highlight">{data.headingHighlight}</span> : null}
            </h2>
            {data.paragraphs.map((paragraph, index) => (
              <p key={index} className={paragraph.big ? 'ab-big' : undefined}>
                <NoteText paragraph={paragraph} />
              </p>
            ))}
            <div className="ab-quote-by">
              {data.signature ? (
                <img className="ab-quote-sig" src={data.signature} alt={`${data.photoName} signature`} />
              ) : null}
              <b>{data.photoName}</b>
              <span>{data.photoCaption}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
