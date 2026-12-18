import { buildAdminJoinEmail, buildUserThankYouEmail, type JoinSubmission } from './joinEmailTemplates'
import {
  buildAdminContactEmail,
  buildUserContactThankYouEmail,
  type ContactSubmission,
} from './contactEmailTemplates'
import {
  buildAdminAudiobookAskEmail,
  buildAdminAudiobookJoinEmail,
  buildUserAudiobookAskThankYouEmail,
  buildUserAudiobookJoinThankYouEmail,
  type AudiobookAskSubmission,
  type AudiobookJoinSubmission,
} from './audiobookEmailTemplates'

export type { JoinSubmission, ContactSubmission, AudiobookAskSubmission, AudiobookJoinSubmission }

type SendCleanResponse = {
  status?: string
  message?: string
  code?: number
  type?: string
}

type SendCleanMailInput = {
  to: string | string[]
  subject: string
  text: string
  html: string
  replyTo?: string
}

function getSendCleanConfig() {
  const ownerId = process.env.SENDCLEAN_OWNER_ID
  const token = process.env.SENDCLEAN_TOKEN
  const smtpUser = process.env.SENDCLEAN_SMTPUSER
  const apiHost = process.env.SENDCLEAN_API_HOST || 'us1-mta1.sendclean.net'

  if (!ownerId || !token || !smtpUser) {
    throw new Error(
      'Missing SendClean configuration. Set SENDCLEAN_OWNER_ID, SENDCLEAN_TOKEN, and SENDCLEAN_SMTPUSER in .env.local.',
    )
  }

  return { ownerId, token, smtpUser, apiHost }
}

function parseRecipients(value: string): string[] {
  return value
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean)
}

export function getSenderName(): string {
  return process.env.SMTP_FROM_NAME || 'HFMS Book'
}

export function getMailFromEmail(): string {
  const email = process.env.SMTP_FROM_EMAIL
  if (!email) {
    throw new Error('Missing SMTP_FROM_EMAIL. Set the sender email address in .env.local.')
  }
  return email
}

export function getReplyEmail(): string {
  return process.env.SMTP_REPLY_EMAIL || getMailFromEmail()
}

export function getJoinNotifyEmail(): string {
  return process.env.JOIN_NOTIFY_EMAIL || process.env.SMTP_REPLY_EMAIL || ''
}

export function getContactNotifyEmail(): string {
  return process.env.CONTACT_NOTIFY_EMAIL || getJoinNotifyEmail()
}

export function getAudiobookNotifyEmail(): string {
  return process.env.AUDIOBOOK_NOTIFY_EMAIL || getContactNotifyEmail() || getJoinNotifyEmail()
}

export function assertJoinMailReady(): void {
  getSendCleanConfig()
  getMailFromEmail()
  if (!getJoinNotifyEmail()) {
    throw new Error('Missing JOIN_NOTIFY_EMAIL. Set the inbox that should receive seat reservations.')
  }
}

export function assertContactMailReady(): void {
  getSendCleanConfig()
  getMailFromEmail()
  if (!getContactNotifyEmail()) {
    throw new Error('Missing CONTACT_NOTIFY_EMAIL. Set the inbox that should receive contact form messages.')
  }
}

export function assertAudiobookMailReady(): void {
  getSendCleanConfig()
  getMailFromEmail()
  if (!getAudiobookNotifyEmail()) {
    throw new Error(
      'Missing AUDIOBOOK_NOTIFY_EMAIL (or JOIN_NOTIFY_EMAIL / CONTACT_NOTIFY_EMAIL). Set the inbox for Audiobook form messages.',
    )
  }
}

export async function sendCommunityOtpEmail(input: {
  to: string
  code: string
  purpose: 'signup' | 'login'
}) {
  getSendCleanConfig()
  const replyEmail = getReplyEmail()
  const action = input.purpose === 'signup' ? 'complete your community signup' : 'sign in to the community'
  const subject =
    input.purpose === 'signup'
      ? 'Your Humans First community verification code'
      : 'Your Humans First community sign-in code'
  const text = [
    `Your verification code is ${input.code}.`,
    '',
    `Use this code to ${action}.`,
    'It expires in 10 minutes. If you did not request this, you can ignore this email.',
  ].join('\n')
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
      <p style="margin:0 0 12px">Your verification code is</p>
      <p style="margin:0 0 16px;font-size:28px;font-weight:700;letter-spacing:0.18em">${input.code}</p>
      <p style="margin:0 0 12px">Use this code to ${action}.</p>
      <p style="margin:0;color:#555">It expires in 10 minutes. If you did not request this, you can ignore this email.</p>
    </div>
  `

  await sendViaSendClean({
    to: input.to,
    replyTo: replyEmail,
    subject,
    text,
    html,
  })
}

async function sendViaSendClean({ to, subject, text, html, replyTo }: SendCleanMailInput) {
  const { ownerId, token, smtpUser, apiHost } = getSendCleanConfig()
  const recipients = (Array.isArray(to) ? to : parseRecipients(to)).map((email) => ({
    email,
    type: 'to' as const,
  }))

  if (recipients.length === 0) {
    throw new Error('No recipient email address provided.')
  }

  const response = await fetch(`https://api.${apiHost}/v1.0/messages/sendMail`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      owner_id: ownerId,
      token,
      smtp_user_name: smtpUser,
      message: {
        html,
        text,
        subject,
        from_email: getMailFromEmail(),
        from_name: getSenderName(),
        to: recipients,
        ...(replyTo ? { headers: { 'Reply-To': replyTo } } : {}),
      },
    }),
  })

  const data = (await response.json()) as SendCleanResponse
  if (!response.ok || data.status === 'error') {
    throw new Error(data.message || 'SendClean failed to send email.')
  }
}

export async function sendJoinEmails(submission: JoinSubmission) {
  const notifyEmail = getJoinNotifyEmail()
  const replyEmail = getReplyEmail()
  const adminEmail = buildAdminJoinEmail(submission)
  const thankYouEmail = buildUserThankYouEmail(submission)

  await Promise.all([
    sendViaSendClean({
      to: notifyEmail,
      replyTo: submission.email,
      subject: `[Join] New seat reservation — ${submission.city}`,
      text: adminEmail.text,
      html: adminEmail.html,
    }),
    sendViaSendClean({
      to: submission.email,
      replyTo: replyEmail,
      subject: 'Thank you — your seat is reserved | Humans First',
      text: thankYouEmail.text,
      html: thankYouEmail.html,
    }),
  ])
}

export async function sendContactEmails(submission: ContactSubmission) {
  const notifyEmail = getContactNotifyEmail()
  const replyEmail = getReplyEmail()
  const adminEmail = buildAdminContactEmail(submission)
  const thankYouEmail = buildUserContactThankYouEmail(submission)

  await Promise.all([
    sendViaSendClean({
      to: notifyEmail,
      replyTo: submission.email,
      subject: `[Contact] New message from ${submission.name}`,
      text: adminEmail.text,
      html: adminEmail.html,
    }),
    sendViaSendClean({
      to: submission.email,
      replyTo: replyEmail,
      subject: 'We received your message | Humans First',
      text: thankYouEmail.text,
      html: thankYouEmail.html,
    }),
  ])
}

export async function sendAudiobookAskEmails(submission: AudiobookAskSubmission) {
  const notifyEmail = getAudiobookNotifyEmail()
  const replyEmail = getReplyEmail()
  const adminEmail = buildAdminAudiobookAskEmail(submission)
  const jobs = [
    sendViaSendClean({
      to: notifyEmail,
      replyTo: submission.email || replyEmail,
      subject: `[Audiobook Ask] Question from ${submission.name}`,
      text: adminEmail.text,
      html: adminEmail.html,
    }),
  ]

  if (submission.email) {
    const thankYouEmail = buildUserAudiobookAskThankYouEmail(submission)
    jobs.push(
      sendViaSendClean({
        to: submission.email,
        replyTo: replyEmail,
        subject: 'We received your question | Humans First',
        text: thankYouEmail.text,
        html: thankYouEmail.html,
      }),
    )
  }

  await Promise.all(jobs)
}

export async function sendAudiobookJoinEmails(submission: AudiobookJoinSubmission) {
  const notifyEmail = getAudiobookNotifyEmail()
  const replyEmail = getReplyEmail()
  const adminEmail = buildAdminAudiobookJoinEmail(submission)
  const jobs = [
    sendViaSendClean({
      to: notifyEmail,
      replyTo: submission.email || replyEmail,
      subject: `[Audiobook Join] ${submission.name}`,
      text: adminEmail.text,
      html: adminEmail.html,
    }),
  ]

  if (submission.email) {
    const thankYouEmail = buildUserAudiobookJoinThankYouEmail(submission)
    jobs.push(
      sendViaSendClean({
        to: submission.email,
        replyTo: replyEmail,
        subject: 'Welcome to the Humans First community',
        text: thankYouEmail.text,
        html: thankYouEmail.html,
      }),
    )
  }

  await Promise.all(jobs)
}
