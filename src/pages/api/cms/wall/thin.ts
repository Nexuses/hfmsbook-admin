import type { NextApiRequest, NextApiResponse } from 'next'
import { getDb, WALL_COLLECTION } from '@/lib/mongodb'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'

/**
 * DELETE oldest half of wall_submissions (keeps newest 50%).
 * Admin session required.
 */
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
    const db = await getDb()
    const collection = db.collection(WALL_COLLECTION)
    const all = await collection.find({}).sort({ createdAt: -1 }).project({ _id: 1 }).toArray()
    const total = all.length
    const keepCount = Math.ceil(total / 2)
    const deleteIds = all.slice(keepCount).map((doc) => doc._id)

    if (deleteIds.length === 0) {
      return res.status(200).json({ total, kept: total, deleted: 0 })
    }

    const result = await collection.deleteMany({ _id: { $in: deleteIds } })
    return res.status(200).json({
      total,
      kept: keepCount,
      deleted: result.deletedCount,
    })
  } catch (error) {
    console.error('Wall thin error:', error)
    return res.status(500).json({ error: 'Failed to thin wall submissions.' })
  }
}
