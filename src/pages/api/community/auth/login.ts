import type { NextApiRequest, NextApiResponse } from 'next'
import { getRequestIp, isHoneypotTriggered, isRateLimited } from '@/lib/formSpamGuard'
import { sendCommunityOtpEmail } from '@/lib/mailer'
import { findMemberByEmail } from '@/lib/community/memberAuth'
import { createOtpRecord } from '@/lib/community/otp'
import { normalizeEmail } from '@/lib/community/validation'

type OkResponse = { ok: true; email: string; purpose: 'login' }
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
      return res.status(200).json({ ok: true, email: 'ok@example.com', purpose: 'login' })
    }

    const ip = getRequestIp(req)
    if (isRateLimited(ip)) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' })
    }

    const email = normalizeEmail(body.email)
    if (!email) {
      return res.status(400).json({ error: 'A valid email is required.' })
    }

    const member = await findMemberByEmail(email)
    // Soft enumeration resistance: same outer message when missing, but only send when active.
    if (member?.accountStatus === 'suspended') {
      return res.status(403).json({ error: 'This account is suspended. Contact support.' })
    }

    if (member && member.accountStatus === 'active') {
      const { code } = await createOtpRecord({ destination: email, purpose: 'login' })
      await sendCommunityOtpEmail({ to: email, code, purpose: 'login' })
    }

    return res.status(200).json({ ok: true, email, purpose: 'login' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login failed'
    return res.status(500).json({ error: message })
  }
}
