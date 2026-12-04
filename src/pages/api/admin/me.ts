import type { NextApiRequest, NextApiResponse } from 'next'
import { findAdminById, getSessionFromRequest } from '@/lib/adminAuth'

type SuccessResponse = {
  authenticated: true
  email: string
  name?: string
}

type UnauthenticatedResponse = {
  authenticated: false
}

type ErrorResponse = {
  error: string
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SuccessResponse | UnauthenticatedResponse | ErrorResponse>,
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const session = getSessionFromRequest(req)
    if (!session) {
      return res.status(200).json({ authenticated: false })
    }

    const admin = await findAdminById(session.adminId)
    if (!admin) {
      return res.status(200).json({ authenticated: false })
    }

    return res.status(200).json({
      authenticated: true,
      email: admin.email,
      name: admin.name,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to verify session'
    return res.status(500).json({ error: message })
  }
}
