import type { NextApiRequest, NextApiResponse } from 'next'
import {
  findCommunityAdminByEmail,
  touchCommunityAdminLogin,
  verifyPassword,
} from '@/lib/community/adminAuth'
import {
  createAdminSessionToken,
  setCommunityAdminSessionCookie,
} from '@/lib/community/session'
import { normalizeEmail } from '@/lib/community/validation'

type OkResponse = { ok: true; email: string; name?: string }
type ErrorResponse = { error: string }

function normalizePassword(value: unknown) {
  if (typeof value !== 'string') return null
  if (!value || value.length > 200) return null
  return value
}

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
      return res.status(503).json({ error: 'Community database is not configured. Set MONGODB_URL.' })
    }

    const email = normalizeEmail(req.body?.email)
    const password = normalizePassword(req.body?.password)
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' })
    }

    const admin = await findCommunityAdminByEmail(email)
    if (!admin || !admin.active || !verifyPassword(password, admin.passwordHash, admin.passwordSalt)) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    await touchCommunityAdminLogin(admin._id)
    const token = createAdminSessionToken(admin._id.toString(), admin.email)
    setCommunityAdminSessionCookie(res, token)

    return res.status(200).json({ ok: true, email: admin.email, name: admin.name })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login failed'
    return res.status(500).json({ error: message })
  }
}
