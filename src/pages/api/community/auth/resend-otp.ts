import type { NextApiRequest, NextApiResponse } from 'next'
import { getRequestIp, isRateLimited } from '@/lib/formSpamGuard'
import { sendCommunityOtpEmail } from '@/lib/mailer'
import { findMemberByEmail } from '@/lib/community/memberAuth'
import { createOtpRecord, findLatestActiveOtp } from '@/lib/community/otp'
import { normalizeEmail, normalizePurpose } from '@/lib/community/validation'

type OkResponse = { ok: true }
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
    const ip = getRequestIp(req)
    if (isRateLimited(ip)) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' })
    }

    const email = normalizeEmail(req.body?.email)
    const purpose = normalizePurpose(req.body?.purpose)
    if (!email || !purpose) {
      return res.status(400).json({ error: 'Email and purpose are required.' })
    }

    const latest = await findLatestActiveOtp(email, purpose)
    if (latest && latest.resendAvailableAt.getTime() > Date.now()) {
      return res.status(429).json({ error: 'Please wait before requesting another code.' })
    }

    if (purpose === 'login') {
      const member = await findMemberByEmail(email)
      if (!member || member.accountStatus !== 'active') {
        return res.status(200).json({ ok: true })
      }
      const { code } = await createOtpRecord({ destination: email, purpose: 'login' })
      await sendCommunityOtpEmail({ to: email, code, purpose: 'login' })
      return res.status(200).json({ ok: true })
    }

    const signupPayload = latest?.signupPayload
    if (!signupPayload) {
      return res.status(400).json({ error: 'Signup session expired. Please start again.' })
    }

    const { code } = await createOtpRecord({
      destination: email,
      purpose: 'signup',
      signupPayload,
    })
    await sendCommunityOtpEmail({ to: email, code, purpose: 'signup' })
    return res.status(200).json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to resend code'
    return res.status(500).json({ error: message })
  }
}
