import type { NextApiRequest, NextApiResponse } from 'next'
import {
  createSessionToken,
  findAdminByEmail,
  setAdminSessionCookie,
  verifyPassword,
} from '@/lib/adminAuth'

type SuccessResponse = {
  ok: true
  email: string
  name?: string
}

type ErrorResponse = {
  error: string
}

function normalizeEmail(value: unknown) {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (!email || email.length > 254 || !email.includes('@')) return null
  return email
}

function normalizePassword(value: unknown) {
  if (typeof value !== 'string') return null
  if (!value || value.length > 200) return null
  return value
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SuccessResponse | ErrorResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    if (!process.env.MONGODB_URL) {
      return res.status(503).json({ error: 'Admin database is not configured. Set MONGODB_URL in .env.local.' })
    }
    if (!process.env.ADMIN_SESSION_SECRET) {
      return res.status(503).json({ error: 'Missing ADMIN_SESSION_SECRET in .env.local.' })
    }

    const email = normalizeEmail(req.body?.email)
    const password = normalizePassword(req.body?.password)

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' })
    }

    const admin = await findAdminByEmail(email)
    if (!admin || !verifyPassword(password, admin.passwordHash, admin.passwordSalt)) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    const token = createSessionToken(admin)
    setAdminSessionCookie(res, token)

    return res.status(200).json({
      ok: true,
      email: admin.email,
      name: admin.name,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login failed'
    const lower = message.toLowerCase()
    if (
      lower.includes('ssl') ||
      lower.includes('tls') ||
      lower.includes('mongodb') ||
      lower.includes('server selection') ||
      lower.includes('econn') ||
      lower.includes('enotfound')
    ) {
      return res.status(503).json({
        error:
          'Unable to reach the admin database. Check MONGODB_URL, Atlas Network Access (allow your IP / 0.0.0.0/0 for local), and try again.',
      })
    }
    return res.status(500).json({ error: message })
  }
}
