import type { NextApiRequest, NextApiResponse } from 'next'
import { getRequestIp, isRateLimited } from '@/lib/formSpamGuard'
import {
  activateOrCreateMemberFromSignup,
  findMemberByEmail,
  touchMemberLogin,
} from '@/lib/community/memberAuth'
import {
  consumeOtp,
  findLatestActiveOtp,
  incrementOtpAttempts,
  verifyOtpCode,
} from '@/lib/community/otp'
import {
  createMemberSessionToken,
  setCommunityMemberSessionCookie,
} from '@/lib/community/session'
import { normalizeEmail, normalizeOtpCode, normalizePurpose } from '@/lib/community/validation'

type OkResponse = { ok: true; email: string; name: string }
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

    const ip = getRequestIp(req)
    if (isRateLimited(ip)) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' })
    }

    const email = normalizeEmail(req.body?.email)
    const code = normalizeOtpCode(req.body?.code)
    const purpose = normalizePurpose(req.body?.purpose)

    if (!email || !code || !purpose) {
      return res.status(400).json({ error: 'Email, purpose, and a 6-digit code are required.' })
    }

    const otp = await findLatestActiveOtp(email, purpose)
    if (!otp) {
      return res.status(400).json({ error: 'Code expired or not found. Request a new one.' })
    }

    if (otp.attemptCount >= otp.maxAttempts) {
      return res.status(429).json({ error: 'Too many incorrect attempts. Request a new code.' })
    }

    if (!verifyOtpCode(code, otp.codeHash)) {
      await incrementOtpAttempts(otp._id)
      return res.status(401).json({ error: 'Incorrect verification code.' })
    }

    await consumeOtp(otp._id)

    if (purpose === 'signup') {
      if (!otp.signupPayload) {
        return res.status(400).json({ error: 'Signup session expired. Please start again.' })
      }
      const member = await activateOrCreateMemberFromSignup(otp.signupPayload)
      const token = createMemberSessionToken(member._id.toString(), member.email)
      setCommunityMemberSessionCookie(res, token)
      return res.status(200).json({ ok: true, email: member.email, name: member.name })
    }

    const member = await findMemberByEmail(email)
    if (!member || member.accountStatus !== 'active') {
      return res.status(401).json({ error: 'Unable to sign in with this account.' })
    }

    await touchMemberLogin(member._id)
    const token = createMemberSessionToken(member._id.toString(), member.email)
    setCommunityMemberSessionCookie(res, token)
    return res.status(200).json({ ok: true, email: member.email, name: member.name })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Verification failed'
    return res.status(500).json({ error: message })
  }
}
