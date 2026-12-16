import { ObjectId } from 'mongodb'
import { getDb, WALL_COLLECTION } from './mongodb'
import type { WallSubmissionRow } from './wallSubmissions'

export type { WallSubmissionRow }

function toIso(value: Date | string | undefined) {
  if (!value) return new Date(0).toISOString()
  if (value instanceof Date) return value.toISOString()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? new Date(0).toISOString() : parsed.toISOString()
}

export async function listWallSubmissions(): Promise<WallSubmissionRow[]> {
  if (!process.env.MONGODB_URI) return []

  const db = await getDb()
  const docs = await db
    .collection(WALL_COLLECTION)
    .find({})
    .sort({ createdAt: -1 })
    .toArray()

  return docs.map((doc) => ({
    id: String(doc._id),
    word: typeof doc.word === 'string' ? doc.word : '',
    name: typeof doc.name === 'string' ? doc.name : 'Anonymous',
    createdAt: toIso(doc.createdAt as Date | string | undefined),
  }))
}

export async function countWallSubmissions(): Promise<number> {
  if (!process.env.MONGODB_URI) return 0
  const db = await getDb()
  return db.collection(WALL_COLLECTION).countDocuments()
}

export async function deleteWallSubmissions(ids: string[]): Promise<number> {
  if (!process.env.MONGODB_URI || ids.length === 0) return 0

  const objectIds = ids
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id))

  if (objectIds.length === 0) return 0

  const db = await getDb()
  const result = await db.collection(WALL_COLLECTION).deleteMany({ _id: { $in: objectIds } })
  return result.deletedCount
}

export async function thinWallSubmissions(): Promise<{ total: number; kept: number; deleted: number }> {
  if (!process.env.MONGODB_URI) {
    return { total: 0, kept: 0, deleted: 0 }
  }

  const db = await getDb()
  const collection = db.collection(WALL_COLLECTION)
  const all = await collection.find({}).sort({ createdAt: -1 }).project({ _id: 1 }).toArray()
  const total = all.length
  const keepCount = Math.ceil(total / 2)
  const deleteIds = all.slice(keepCount).map((doc) => doc._id)

  if (deleteIds.length === 0) {
    return { total, kept: total, deleted: 0 }
  }

  const result = await collection.deleteMany({ _id: { $in: deleteIds } })
  return { total, kept: keepCount, deleted: result.deletedCount }
}
