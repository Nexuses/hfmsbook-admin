import type { NextApiRequest, NextApiResponse } from 'next'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import {
  deleteWallSubmissions,
  listWallSubmissions,
  thinWallSubmissions,
} from '@/lib/wallSubmissions.server'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = await requireAdmin(req, res)
  if (!admin) return

  if (!process.env.MONGODB_URI) {
    return res.status(503).json({ error: 'MongoDB is not configured.' })
  }

  try {
    if (req.method === 'GET') {
      const notes = await listWallSubmissions()
      return res.status(200).json({ notes, total: notes.length })
    }

    if (req.method === 'DELETE') {
      const ids = Array.isArray(req.body?.ids)
        ? req.body.ids.filter((id: unknown): id is string => typeof id === 'string')
        : typeof req.body?.id === 'string'
          ? [req.body.id]
          : []

      if (ids.length === 0) {
        return res.status(400).json({ error: 'Provide id or ids to delete.' })
      }

      const deleted = await deleteWallSubmissions(ids)
      return res.status(200).json({ deleted })
    }

    if (req.method === 'POST' && req.body?.action === 'thin') {
      const result = await thinWallSubmissions()
      return res.status(200).json(result)
    }

    return methodNotAllowed(res, ['GET', 'DELETE', 'POST'])
  } catch (error) {
    console.error('Admin wall API error:', error)
    return res.status(500).json({ error: 'Failed to process wall notes.' })
  }
}
