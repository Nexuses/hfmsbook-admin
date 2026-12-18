import type { NextApiRequest, NextApiResponse } from 'next'
import { getRequestIp, isHoneypotTriggered, isRateLimited } from '@/lib/formSpamGuard'
import { sendCommunityOtpEmail } from '@/lib/mailer'
import { findMemberByEmail } from '@/lib/community/memberAuth'
import { createOtpRecord } from '@/lib/community/otp'
import {
  asBoolean,
  normalizeEmail,
  normalizeMobile,
  normalizeOptionalText,
  normalizeRequiredText,
} from '@/lib/community/validation'

type OkResponse = { ok: true; email: string; purpose: 'signup' }
type ErrorResponse = { error: string }

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<OkResponse | ErrorResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    if (!process.env.MONGODB_URL) {
      return res.status(503).json({ error: 'Community database is not configured.' })
    }

    const body = (req.body || {}) as Record<string, unknown>
    if (isHoneypotTriggered(body)) {
      return res.status(200).json({ ok: true, email: 'ok@example.com', purpose: 'signup' })
    }

    const ip = getRequestIp(req)
    if (isRateLimited(ip)) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' })
    }

    const name = normalizeRequiredText(body.name, 120)
    const email = normalizeEmail(body.email)
    const mobile = normalizeMobile(body.mobile)
    const city = normalizeRequiredText(body.city, 100)
    const country = normalizeRequiredText(body.country, 100)
    const currentRole = normalizeRequiredText(body.currentRole, 120)
    const organisation = normalizeOptionalText(body.organisation, 160)
    const humansFirstInterest = normalizeRequiredText(body.humansFirstInterest, 400)
    const emailConsent = asBoolean(body.emailConsent)
    const whatsappConsent = asBoolean(body.whatsappConsent)

    if (!name || !email || mobile === null || !city || !country || !currentRole || organisation === null || !humansFirstInterest) {
      return res.status(400).json({ error: 'Please complete all required fields.' })
    }

    const existing = await findMemberByEmail(email)
    if (existing && existing.accountStatus === 'active') {
      return res.status(409).json({
        error: 'An account with this email already exists. Please log in instead.',
      })
    }
    if (existing && existing.accountStatus === 'suspended') {
      return res.status(403).json({ error: 'This account is suspended. Contact support.' })
    }

    const { code } = await createOtpRecord({
      destination: email,
      purpose: 'signup',
      signupPayload: {
        name,
        email,
        mobile: mobile || undefined,
        city,
        country,
        currentRole,
        organisation: organisation || undefined,
        humansFirstInterest,
        emailConsent,
        whatsappConsent,
      },
    })

    await sendCommunityOtpEmail({ to: email, code, purpose: 'signup' })

    return res.status(200).json({ ok: true, email, purpose: 'signup' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Signup failed'
    return res.status(500).json({ error: message })
  }
}
