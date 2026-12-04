import type { NextApiRequest, NextApiResponse } from 'next'
import { ObjectId } from 'mongodb'
import { getCmsMediaCollection, toMediaPublic } from '@/lib/cms/collections'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = typeof req.query.id === 'string' ? req.query.id : ''
  if (!id || !ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid media id.' })
  }

  try {
    const media = await getCmsMediaCollection()

    if (req.method === 'PATCH') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      const updates: Record<string, unknown> = { updatedAt: new Date() }
      if (typeof req.body?.alt === 'string') updates.alt = req.body.alt
      if (typeof req.body?.archived === 'boolean') updates.archived = req.body.archived

      // Soft-archive only — never delete the binary file from disk.
      await media.updateOne({ _id: new ObjectId(id) }, { $set: updates })
      const doc = await media.findOne({ _id: new ObjectId(id) })
      if (!doc) return res.status(404).json({ error: 'Media not found.' })
      return res.status(200).json({ media: toMediaPublic(doc) })
    }

    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      const result = await media.updateOne(
        { _id: new ObjectId(id) },
        { $set: { archived: true, updatedAt: new Date() } },
      )
      if (!result.matchedCount) return res.status(404).json({ error: 'Media not found.' })
      return res.status(200).json({ ok: true, archived: true })
    }

    return methodNotAllowed(res, ['PATCH', 'DELETE'])
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process media request'
    return res.status(500).json({ error: message })
  }
}
