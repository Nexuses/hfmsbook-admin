import type { NextApiRequest, NextApiResponse } from 'next'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import { thinWallSubmissions } from '@/lib/wallSubmissions.server'

/** @deprecated Prefer POST /api/cms/wall with { action: "thin" } */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST'])
  }

  const admin = await requireAdmin(req, res)
  if (!admin) return

  if (!process.env.MONGODB_URI) {
    return res.status(503).json({ error: 'MongoDB is not configured.' })
  }

  try {
    const result = await thinWallSubmissions()
    return res.status(200).json(result)
  } catch (error) {
    console.error('Wall thin error:', error)
    return res.status(500).json({ error: 'Failed to thin wall submissions.' })
  }
}
