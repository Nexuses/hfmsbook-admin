import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { ObjectId, type WithId } from 'mongodb'
import {
  COMMUNITY_ADMINS_COLLECTION,
  ensureCommunityIndexes,
  getCommunityDb,
} from './mongodb'
import type { CommunityAdmin } from './types'

export function hashPassword(password: string, salt?: string) {
  const resolvedSalt = salt || randomBytes(16).toString('hex')
  const hash = scryptSync(password, resolvedSalt, 64).toString('hex')
  return { hash, salt: resolvedSalt }
}

export function verifyPassword(password: string, passwordHash: string, passwordSalt: string) {
  const { hash } = hashPassword(password, passwordSalt)
  const left = Buffer.from(hash, 'hex')
  const right = Buffer.from(passwordHash, 'hex')
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export async function findCommunityAdminByEmail(email: string) {
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  return db
    .collection<CommunityAdmin>(COMMUNITY_ADMINS_COLLECTION)
    .findOne({ email: email.trim().toLowerCase() })
}

export async function findCommunityAdminById(id: string) {
  if (!ObjectId.isValid(id)) return null
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  return db.collection<CommunityAdmin>(COMMUNITY_ADMINS_COLLECTION).findOne({ _id: new ObjectId(id) })
}

export async function ensureCommunityAdmin(
  email: string,
  password: string,
  name = 'Community Admin',
): Promise<WithId<CommunityAdmin>> {
  const normalizedEmail = email.trim().toLowerCase()
  const existing = await findCommunityAdminByEmail(normalizedEmail)
  if (existing) return existing

  const { hash, salt } = hashPassword(password)
  const now = new Date()
  const doc: CommunityAdmin = {
    email: normalizedEmail,
    passwordHash: hash,
    passwordSalt: salt,
    name,
    role: 'super_admin',
    active: true,
    createdAt: now,
    updatedAt: now,
  }

  const db = await getCommunityDb()
  const result = await db.collection<CommunityAdmin>(COMMUNITY_ADMINS_COLLECTION).insertOne(doc)
  return { ...doc, _id: result.insertedId }
}

export async function touchCommunityAdminLogin(id: ObjectId) {
  const db = await getCommunityDb()
  await db.collection(COMMUNITY_ADMINS_COLLECTION).updateOne(
    { _id: id },
    { $set: { lastLoginAt: new Date(), updatedAt: new Date() } },
  )
}
