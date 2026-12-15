import { useEffect, useRef, useState } from 'react'
import { AUDIOBOOK_ROLES, type AudiobookAskData } from '@/data/audiobook'
import { checkContact } from './formUtils'
import { SectionHeading } from './SectionHeading'

const MAX_QUESTION = 280

type Errors = { question: boolean; name: boolean; email: boolean; phone: boolean; contact: boolean }
const NO_ERRORS: Errors = { question: false, name: false, email: false, phone: false, contact: false }

export function AskVineet({ data }: { data: AudiobookAskData }) {
  const [question, onQuestionChange] = useState('')
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [role, setRole] = useState(AUDIOBOOK_ROLES[0])
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [publish, setPublish] = useState(false)
  const [updatesWhatsapp, setUpdatesWhatsapp] = useState(false)
  const [updatesEmail, setUpdatesEmail] = useState(false)
  const [errors, setErrors] = useState<Errors>(NO_ERRORS)
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const formOpenedAtRef = useRef(0)

  useEffect(() => {
    formOpenedAtRef.current = Date.now()
  }, [])

  async function submit() {
    const contact = checkContact(email, phone)
    const next: Errors = {
      question: question.trim().length < 10,
      name: !name.trim(),
      email: contact.emailBad,
      phone: contact.phoneBad,
      contact: contact.missing,
    }
    setErrors(next)
    setSubmitError('')
    if (next.question || next.name || !contact.ok) return

    setSubmitting(true)
    try {
      const response = await fetch('/api/audiobook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'audiobook-ask',
          question: question.trim(),
          name: name.trim(),
          city: city.trim(),
          role,
          email: email.trim(),
          phone: phone.trim(),
          publish,
          updatesWhatsapp,
          updatesEmail,
          website: '',
          company: '',
          fax: '',
          formOpenedAt: formOpenedAtRef.current,
        }),
      })

      const contentType = response.headers.get('content-type') ?? ''
      const dataJson = contentType.includes('application/json')
        ? ((await response.json()) as { error?: string })
        : null

      if (!response.ok) {
        setSubmitError(dataJson?.error || 'Something went wrong. Please try again.')
        setSubmitting(false)
        return
      }

      setSubmitting(false)
      setSent(true)
    } catch {
      setSubmitting(false)
      setSubmitError('Unable to reach the server. Please try again.')
    }
  }

  function askAnother() {
    setSent(false)
    onQuestionChange('')
    setSubmitError('')
    formOpenedAtRef.current = Date.now()
  }

  return (
    <section className="ab-ask" id="ask">
      <div className="ab-wrap ab-ask-grid">
        <div>
          <SectionHeading
            eyebrow={data.eyebrow}
            before={data.headingBefore}
            highlight={data.headingHighlight}
          />
          <p className="ab-lead">{data.lead}</p>
          <div className="ab-mag">
            <ol className="ab-steps">
              {data.steps.map((step, index) => (
                <li key={step}>
                  <span>{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className={`ab-form${sent ? ' ab-sent' : ''}`}>
          <div className="ab-fbody">
            <div className="ab-chips">
              <small>{data.nudgeLabel}</small>
              {data.nudges.map((nudge) => (
                <button
                  key={nudge.label}
                  type="button"
                  className="ab-chip"
                  onClick={() => {
                    onQuestionChange(nudge.text)
                    questionRef.current?.focus()
                  }}
                >
                  {nudge.label}
                </button>
              ))}
            </div>

            <label className={`ab-fld${errors.question ? ' ab-bad' : ''}`}>
              <span>
                Your question{' '}
                <em className="ab-cnt">
                  {question.length}/{MAX_QUESTION}
                </em>
              </span>
              <textarea
                ref={questionRef}
                value={question}
                maxLength={MAX_QUESTION}
                placeholder="Type your question for Vineet"
                onChange={(event) => onQuestionChange(event.target.value)}
              />
              <div className="ab-err">Add a question of at least 10 characters.</div>
            </label>

            <div className="ab-fg2">
              <label className={`ab-fld${errors.name ? ' ab-bad' : ''}`}>
                <span>Name</span>
                <input value={name} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
                <div className="ab-err">Please add your name.</div>
              </label>
              <label className="ab-fld">
                <span>City</span>
                <input value={city} autoComplete="address-level2" onChange={(e) => setCity(e.target.value)} />
              </label>
              <label className="ab-fld">
                <span>Role</span>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  {AUDIOBOOK_ROLES.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className={`ab-fld${errors.email ? ' ab-bad' : ''}`}>
                <span>Email</span>
                <input
                  type="email"
                  value={email}
                  autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                />
                <div className="ab-err">Check this email address.</div>
              </label>
              <label className={`ab-fld ab-full${errors.phone ? ' ab-bad' : ''}`}>
                <span>WhatsApp number</span>
                <input
                  type="tel"
                  value={phone}
                  autoComplete="tel"
                  placeholder="+91"
                  onChange={(e) => setPhone(e.target.value)}
                />
                <div className="ab-err">Check this number.</div>
              </label>
            </div>
            <div className={`ab-fld${errors.contact ? ' ab-bad' : ''}`}>
              <div className="ab-err" style={{ margin: '-6px 0 10px' }}>
                Add an email or a WhatsApp number so we can reach you if Vineet answers.
              </div>
            </div>

            {/* Honeypot fields — hidden from people, filled by bots */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0, overflow: 'hidden' }}>
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
              <label>
                Company
                <input name="company" tabIndex={-1} autoComplete="off" />
              </label>
              <label>
                Fax
                <input name="fax" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <label className="ab-ck">
              <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> I am
              happy for my first name and city to be published if Vineet answers my question.
            </label>
            <label className="ab-ck">
              <input
                type="checkbox"
                checked={updatesWhatsapp}
                onChange={(e) => setUpdatesWhatsapp(e.target.checked)}
              />{' '}
              Send me updates on WhatsApp.
            </label>
            <label className="ab-ck">
              <input
                type="checkbox"
                checked={updatesEmail}
                onChange={(e) => setUpdatesEmail(e.target.checked)}
              />{' '}
              Send me updates by email.
            </label>
            {submitError ? (
              <p className="ab-err" style={{ display: 'block', margin: '0 0 12px' }} role="alert">
                {submitError}
              </p>
            ) : null}
            <button type="button" className="ab-sub-btn" onClick={submit} disabled={submitting}>
              {submitting ? 'Sending…' : data.submitLabel}
            </button>
          </div>

          <div className="ab-thanks" role="status">
            <span className="ab-eyebrow">{data.thanksEyebrow}</span>
            <h3>Thank you, {name.trim()}.</h3>
            <p>{data.thanksText}</p>
            <p>{data.thanksNote}</p>
            <button type="button" onClick={askAnother}>
              {data.anotherLabel}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
