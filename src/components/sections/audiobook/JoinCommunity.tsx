import { useEffect, useRef, useState } from 'react'
import { AUDIOBOOK_ROLES, type AudiobookData } from '@/data/audiobook'
import { checkContact } from './formUtils'
import { SectionHeading } from './SectionHeading'

type Errors = { name: boolean; email: boolean; phone: boolean; contact: boolean }
const NO_ERRORS: Errors = { name: false, email: false, phone: false, contact: false }

export function JoinCommunity({ data }: { data: AudiobookData['join'] }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [role, setRole] = useState(AUDIOBOOK_ROLES[0])
  const [wants, setWants] = useState<string[]>([])
  const [updatesWhatsapp, setUpdatesWhatsapp] = useState(false)
  const [updatesEmail, setUpdatesEmail] = useState(false)
  const [errors, setErrors] = useState<Errors>(NO_ERRORS)
  const [message, setMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const formOpenedAtRef = useRef(0)

  useEffect(() => {
    formOpenedAtRef.current = Date.now()
  }, [])

  function toggleWant(want: string) {
    setWants((current) => (current.includes(want) ? current.filter((item) => item !== want) : [...current, want]))
  }

  async function submit() {
    const contact = checkContact(email, phone)
    const next: Errors = {
      name: !name.trim(),
      email: contact.emailBad,
      phone: contact.phoneBad,
      contact: contact.missing,
    }
    setErrors(next)
    setSubmitError('')
    if (next.name || !contact.ok) return

    setSubmitting(true)
    try {
      const response = await fetch('/api/audiobook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'audiobook-join',
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim(),
          role,
          wants,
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

      const viaWhatsapp = updatesWhatsapp && phone.trim()
      const viaEmail = updatesEmail && email.trim()
      setMessage(
        viaWhatsapp && viaEmail
          ? 'Your welcome email and WhatsApp message are on their way.'
          : viaWhatsapp
            ? 'Your welcome WhatsApp message is on its way.'
            : viaEmail
              ? 'Your welcome email is on its way.'
              : 'You are on the list. Tick a box next time to get updates by email or WhatsApp.',
      )
      setSubmitting(false)
    } catch {
      setSubmitting(false)
      setSubmitError('Unable to reach the server. Please try again.')
    }
  }

  return (
    <section className="ab-joins" id="join">
      <div className="ab-wrap ab-ask-grid">
        <div>
          <SectionHeading
            eyebrow={data.eyebrow}
            before={data.headingBefore}
            highlight={data.headingHighlight}
          />
          <p className="ab-lead">{data.lead}</p>
          <ul className="ab-perks">
            {data.perks.map((perk) => (
              <li key={perk}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#111"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12l5 5 9-10" />
                </svg>{' '}
                {perk}
              </li>
            ))}
          </ul>
        </div>

        <div className={`ab-form${message ? ' ab-sent' : ''}`}>
          <div className="ab-fbody">
            <div className="ab-fg2">
              <label className={`ab-fld${errors.name ? ' ab-bad' : ''}`}>
                <span>Name</span>
                <input value={name} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
                <div className="ab-err">Please add your name.</div>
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
                Add an email or a WhatsApp number.
              </div>
            </div>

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

            <details className="ab-more">
              <summary>Tell us a little more (optional)</summary>
              <div className="ab-fg2">
                <label className="ab-fld">
                  <span>City</span>
                  <input value={city} onChange={(e) => setCity(e.target.value)} />
                </label>
                <label className="ab-fld">
                  <span>Role</span>
                  <select value={role} onChange={(e) => setRole(e.target.value)}>
                    {AUDIOBOOK_ROLES.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
              <span className="ab-lbl">{data.wantsLabel}</span>
              <div className="ab-tick">
                {data.wants.map((want) => (
                  <label key={want} className="ab-ck">
                    <input
                      type="checkbox"
                      checked={wants.includes(want)}
                      onChange={() => toggleWant(want)}
                    />{' '}
                    {want}
                  </label>
                ))}
              </div>
            </details>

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
              {submitting ? 'Joining…' : data.submitLabel}
            </button>
          </div>

          <div className="ab-thanks" role="status">
            <span className="ab-eyebrow">You are in</span>
            <h3>Welcome, {name.trim()}.</h3>
            <p>{message}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
