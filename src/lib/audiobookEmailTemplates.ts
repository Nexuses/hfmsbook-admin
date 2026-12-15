import { detailRow, emailHeader, emailShell, escapeHtml } from './joinEmailTemplates'

export type AudiobookAskSubmission = {
  question: string
  name: string
  city: string
  role: string
  email: string
  phone: string
  publish: boolean
  updatesWhatsapp: boolean
  updatesEmail: boolean
}

export type AudiobookJoinSubmission = {
  name: string
  email: string
  phone: string
  city: string
  role: string
  wants: string[]
  updatesWhatsapp: boolean
  updatesEmail: boolean
}

function submittedAtLabel() {
  return new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })
}

function yesNo(value: boolean) {
  return value ? 'Yes' : 'No'
}

export function buildAdminAudiobookAskEmail(submission: AudiobookAskSubmission) {
  const submittedAt = submittedAtLabel()
  const contact = [submission.email, submission.phone].filter(Boolean).join(' · ') || '—'

  const text = [
    'New Ask Vineet question — Audiobook',
    '',
    `Name: ${submission.name}`,
    `Email: ${submission.email || '—'}`,
    `WhatsApp: ${submission.phone || '—'}`,
    `City: ${submission.city || '—'}`,
    `Role: ${submission.role || '—'}`,
    `Publish first name/city: ${yesNo(submission.publish)}`,
    `Updates WhatsApp: ${yesNo(submission.updatesWhatsapp)}`,
    `Updates email: ${yesNo(submission.updatesEmail)}`,
    `Submitted: ${submittedAt}`,
    '',
    'Question:',
    submission.question,
  ].join('\n')

  const html = emailShell(
    `
      ${emailHeader('Ask Vineet question', 'A new question arrived from the Audiobook page.')}
      <tr>
        <td style="padding:28px 32px;">
          <p style="margin:0 0 18px;font-size:16px;line-height:1.6;color:#444444;">
            Someone submitted a question through the <strong>Ask Vineet</strong> form on the Audiobook page.
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
            ${detailRow('Name', submission.name)}
            ${detailRow('Email', submission.email || '—')}
            ${detailRow('WhatsApp', submission.phone || '—')}
            ${detailRow('City', submission.city || '—')}
            ${detailRow('Role', submission.role || '—')}
            ${detailRow('Publish first name/city', yesNo(submission.publish))}
            ${detailRow('Updates WhatsApp', yesNo(submission.updatesWhatsapp))}
            ${detailRow('Updates email', yesNo(submission.updatesEmail))}
            ${detailRow('Submitted', submittedAt)}
          </table>
          <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6b6b6b;">
            Question
          </p>
          <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#111111;white-space:pre-wrap;">
            ${escapeHtml(submission.question)}
          </p>
          ${
            submission.email
              ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="border-radius:999px;background-color:#111111;">
                <a href="mailto:${escapeHtml(submission.email)}" style="display:inline-block;padding:14px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
                  Reply to ${escapeHtml(submission.name)}
                </a>
              </td>
            </tr>
          </table>`
              : `<p style="margin:0;font-size:14px;color:#6b6b6b;">Contact: ${escapeHtml(contact)}</p>`
          }
        </td>
      </tr>
    `,
    `New Ask Vineet question from ${submission.name}.`,
  )

  return { text, html }
}

export function buildUserAudiobookAskThankYouEmail(submission: AudiobookAskSubmission) {
  const text = [
    `Hi ${submission.name},`,
    '',
    'Thank you for sending your question to Vineet.',
    'Our team reads every question. Vineet personally answers selected questions in The Human Edit.',
    '',
    'If you ticked updates, we will also keep you posted.',
    '',
    '— The Humans First team',
  ].join('\n')

  const html = emailShell(
    `
      ${emailHeader('Question received', 'Thank you for asking Vineet.')}
      <tr>
        <td style="padding:28px 32px;">
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#444444;">
            Hi ${escapeHtml(submission.name)},
          </p>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#444444;">
            Thank you for sending your question. Our team reads every one, and Vineet personally answers selected questions in <strong>The Human Edit</strong>.
          </p>
          <p style="margin:0;font-size:16px;line-height:1.6;color:#444444;">
            — The Humans First team
          </p>
        </td>
      </tr>
    `,
    'Thank you for your question.',
  )

  return { text, html }
}

export function buildAdminAudiobookJoinEmail(submission: AudiobookJoinSubmission) {
  const submittedAt = submittedAtLabel()
  const wants = submission.wants.length ? submission.wants.join(', ') : '—'

  const text = [
    'New Audiobook community signup',
    '',
    `Name: ${submission.name}`,
    `Email: ${submission.email || '—'}`,
    `WhatsApp: ${submission.phone || '—'}`,
    `City: ${submission.city || '—'}`,
    `Role: ${submission.role || '—'}`,
    `Interests: ${wants}`,
    `Updates WhatsApp: ${yesNo(submission.updatesWhatsapp)}`,
    `Updates email: ${yesNo(submission.updatesEmail)}`,
    `Submitted: ${submittedAt}`,
  ].join('\n')

  const html = emailShell(
    `
      ${emailHeader('Community signup', 'Someone joined from the Audiobook page.')}
      <tr>
        <td style="padding:28px 32px;">
          <p style="margin:0 0 18px;font-size:16px;line-height:1.6;color:#444444;">
            A new signup came in from the <strong>Join the community</strong> form on the Audiobook page.
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 8px;">
            ${detailRow('Name', submission.name)}
            ${detailRow('Email', submission.email || '—')}
            ${detailRow('WhatsApp', submission.phone || '—')}
            ${detailRow('City', submission.city || '—')}
            ${detailRow('Role', submission.role || '—')}
            ${detailRow('Interests', wants)}
            ${detailRow('Updates WhatsApp', yesNo(submission.updatesWhatsapp))}
            ${detailRow('Updates email', yesNo(submission.updatesEmail))}
            ${detailRow('Submitted', submittedAt)}
          </table>
        </td>
      </tr>
    `,
    `New Audiobook community signup from ${submission.name}.`,
  )

  return { text, html }
}

export function buildUserAudiobookJoinThankYouEmail(submission: AudiobookJoinSubmission) {
  const text = [
    `Hi ${submission.name},`,
    '',
    'Welcome to the Humans First community.',
    'You are on the list. Vineet’s best ideas will find you — Sparks, Idea Shots, and The Human Edit.',
    '',
    '— The Humans First team',
  ].join('\n')

  const html = emailShell(
    `
      ${emailHeader('You are in', 'Welcome to the Humans First community.')}
      <tr>
        <td style="padding:28px 32px;">
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#444444;">
            Hi ${escapeHtml(submission.name)},
          </p>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#444444;">
            Welcome to the Humans First community. You are on the list — Sparks, Idea Shots, and The Human Edit are on their way.
          </p>
          <p style="margin:0;font-size:16px;line-height:1.6;color:#444444;">
            — The Humans First team
          </p>
        </td>
      </tr>
    `,
    'Welcome to the Humans First community.',
  )

  return { text, html }
}
