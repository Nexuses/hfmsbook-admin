import type { NextApiRequest, NextApiResponse } from 'next'
import { findAdminById, getSessionFromRequest } from '@/lib/adminAuth'

export async function requireAdmin(req: NextApiRequest, res: NextApiResponse) {
  const session = getSessionFromRequest(req)
  if (!session) {
    res.status(401).json({ error: 'Unauthorized' })
    return null
  }

  const admin = await findAdminById(session.adminId)
  if (!admin) {
    res.status(401).json({ error: 'Unauthorized' })
    return null
  }

  return admin
}

export function methodNotAllowed(res: NextApiResponse, allow: string[]) {
  res.setHeader('Allow', allow.join(', '))
  return res.status(405).json({ error: 'Method not allowed' })
}
