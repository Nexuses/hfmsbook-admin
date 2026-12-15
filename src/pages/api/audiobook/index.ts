import type { NextApiRequest, NextApiResponse } from 'next'
import { AUDIOBOOK_ROLES } from '@/data/audiobook'
import {
  saveAudiobookAskSubmission,
  saveAudiobookJoinSubmission,
} from '@/lib/formPersistence'
import { evaluateFormSpam, getRequestIp } from '@/lib/formSpamGuard'
import {
  assertAudiobookMailReady,
  sendAudiobookAskEmails,
  sendAudiobookJoinEmails,
  type AudiobookAskSubmission,
  type AudiobookJoinSubmission,
} from '@/lib/mailer'

type SuccessResponse = { ok: true }
type ErrorResponse = { error: string }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[\d\s-]{7,}$/

function asString(value: unknown, max = 200): string {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, max)
}

function normalizeEmail(value: unknown): string {
  const trimmed = asString(value, 254).toLowerCase()
  if (!trimmed) return ''
  if (!EMAIL_PATTERN.test(trimmed)) return ''
  return trimmed
}

function normalizePhone(value: unknown): string {
  const trimmed = asString(value, 24)
  if (!trimmed) return ''
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15 || !PHONE_PATTERN.test(trimmed)) return ''
  return trimmed
}

function normalizeRole(value: unknown): string {
  const trimmed = asString(value, 80)
  if ((AUDIOBOOK_ROLES as readonly string[]).includes(trimmed)) return trimmed
  return AUDIOBOOK_ROLES[0]
}

function normalizeWants(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12)
}

function hasValidContact(email: string, phone: string, body: Record<string, unknown>) {
  const rawEmail = asString(body.email, 254)
  const rawPhone = asString(body.phone, 24)
  if (rawEmail && !email) return false
  if (rawPhone && !phone) return false
  return Boolean(email || phone)
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SuccessResponse | ErrorResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const formType = asString(body.formType, 40)

  if (formType !== 'audiobook-ask' && formType !== 'audiobook-join') {
    return res.status(400).json({ error: 'Invalid audiobook form submission.' })
  }

  const name = asString(body.name, 100)
  if (!name) {
    return res.status(400).json({ error: 'Please enter your name.' })
  }

  const email = normalizeEmail(body.email)
  const phone = normalizePhone(body.phone)
  if (!hasValidContact(email, phone, body)) {
    return res.status(400).json({ error: 'Please add a valid email or WhatsApp number.' })
  }

  const spam = evaluateFormSpam(body, getRequestIp(req), name)
  if (spam === 'silent_drop') {
    return res.status(200).json({ ok: true })
  }
  if (spam === 'rate_limited') {
    return res.status(429).json({ error: 'Too many requests. Please try again later.' })
  }

  try {
    assertAudiobookMailReady()

    if (formType === 'audiobook-ask') {
      const question = asString(body.question, 280)
      if (question.length < 10) {
        return res.status(400).json({ error: 'Please enter a question of at least 10 characters.' })
      }

      const submission: AudiobookAskSubmission = {
        question,
        name,
        city: asString(body.city, 80),
        role: normalizeRole(body.role),
        email,
        phone,
        publish: Boolean(body.publish),
        updatesWhatsapp: Boolean(body.updatesWhatsapp),
        updatesEmail: Boolean(body.updatesEmail),
      }

      await saveAudiobookAskSubmission(submission)
      await sendAudiobookAskEmails(submission)
      return res.status(200).json({ ok: true })
    }

    const submission: AudiobookJoinSubmission = {
      name,
      email,
      phone,
      city: asString(body.city, 80),
      role: normalizeRole(body.role),
      wants: normalizeWants(body.wants),
      updatesWhatsapp: Boolean(body.updatesWhatsapp),
      updatesEmail: Boolean(body.updatesEmail),
    }

    await saveAudiobookJoinSubmission(submission)
    await sendAudiobookJoinEmails(submission)
    return res.status(200).json({ ok: true })
  } catch (error) {
    console.error('Audiobook API error:', error)
    const message = error instanceof Error ? error.message : 'Failed to send your submission.'
    const status =
      message.includes('Missing SendClean') ||
      message.includes('Missing SMTP_FROM_EMAIL') ||
      message.includes('AUDIOBOOK_NOTIFY_EMAIL') ||
      message.includes('JOIN_NOTIFY_EMAIL') ||
      message.includes('SendClean failed')
        ? 503
        : 500
    return res.status(status).json({ error: message })
  }
}
