import { useState } from 'react'
import { FAQ_ITEMS, type FaqItem } from '@/data/faq'
import { answerParagraphs, linkifyText } from '@/utils/linkifyText'

export function FaqAccordion({ items }: { items?: FaqItem[] }) {
  const list = items?.length ? items : FAQ_ITEMS
  const initialOpen = Math.max(
    0,
    list.findIndex((item) => item.open),
  )
  const [openIndex, setOpenIndex] = useState(initialOpen)

  return (
    <div className="hfms-faq-list">
      {list.map((item, index) => {
        const isOpen = index === openIndex

        return (
          <article key={item.question} className={`hfms-faq-item${isOpen ? ' is-open' : ''}`}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? -1 : index)}
            >
              <span>{item.question}</span>
              <b aria-hidden="true">+</b>
            </button>
            <div className="hfms-faq-answer">
              <div className="hfms-faq-answer-inner">
                {answerParagraphs(item.answer).map((paragraph) => (
                  <p key={paragraph}>{linkifyText(paragraph)}</p>
                ))}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
