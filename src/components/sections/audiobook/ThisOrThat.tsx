import { useState } from 'react'
import type { AudiobookData } from '@/data/audiobook'

type Choice = 'a' | 'b'

// Starting tallies shown in the prototype; a real vote count can replace these later.
const START_VOTES: Record<Choice, number> = { a: 488, b: 796 }

export function ThisOrThat({ data }: { data: AudiobookData['think'] }) {
  const [choice, setChoice] = useState<Choice | null>(null)
  const voted = choice !== null

  const votes = { ...START_VOTES }
  if (choice) votes[choice] += 1
  const total = votes.a + votes.b

  const options: { key: Choice; label: string; letter: string }[] = [
    { key: 'a', letter: 'A', label: data.optionA },
    { key: 'b', letter: 'B', label: data.optionB },
  ]

  return (
    <div className={`ab-card${voted ? ' ab-voted' : ''}`}>
      <div className="ab-cl">{data.dilemmaLabel}</div>
      <div className="ab-cq">
        <span>{data.dilemmaQuestion}</span>
      </div>
      <div className="ab-opts">
        {options.map((option) => {
          const percent = Math.round((votes[option.key] / total) * 100)
          return (
            <button
              key={option.key}
              type="button"
              className={`ab-opt${choice === option.key ? ' ab-mine' : ''}`}
              onClick={() => setChoice((current) => current ?? option.key)}
            >
              <i className="ab-fill" style={{ width: voted ? `${percent}%` : 0 }} />
              <span>
                {option.letter} &nbsp;{option.label}
              </span>
              <span className="ab-pc">{voted ? `${percent}%` : ''}</span>
            </button>
          )
        })}
      </div>
      <div className="ab-take">
        <b>{data.answerLabel}</b>
        <p>{data.answerText}</p>
        {data.answerNote ? <small>{data.answerNote}</small> : null}
      </div>
      <div className="ab-cfoot">
        {data.dilemmaFoot} <a href="#join">{data.dilemmaFootLinkLabel}</a>
      </div>
    </div>
  )
}
