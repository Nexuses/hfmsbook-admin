import { ObjectId, type WithId } from 'mongodb'
import {
  COMMUNITY_MEMBERS_COLLECTION,
  ensureCommunityIndexes,
  getCommunityDb,
} from './mongodb'
import type { CommunityMember } from './types'
import type { SignupPayload } from './otp'

export async function findMemberByEmail(email: string) {
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  return db
    .collection<CommunityMember>(COMMUNITY_MEMBERS_COLLECTION)
    .findOne({ email: email.trim().toLowerCase() })
}

export async function findMemberById(id: string) {
  if (!ObjectId.isValid(id)) return null
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  return db.collection<CommunityMember>(COMMUNITY_MEMBERS_COLLECTION).findOne({ _id: new ObjectId(id) })
}

export async function countMembers() {
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  const [total, active, pending] = await Promise.all([
    db.collection(COMMUNITY_MEMBERS_COLLECTION).countDocuments({}),
    db.collection(COMMUNITY_MEMBERS_COLLECTION).countDocuments({ accountStatus: 'active' }),
    db.collection(COMMUNITY_MEMBERS_COLLECTION).countDocuments({ accountStatus: 'pending' }),
  ])
  return { total, active, pending }
}

export async function activateOrCreateMemberFromSignup(
  payload: SignupPayload,
): Promise<WithId<CommunityMember>> {
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  const email = payload.email.trim().toLowerCase()
  const now = new Date()
  const existing = await findMemberByEmail(email)

  if (existing) {
    await db.collection(COMMUNITY_MEMBERS_COLLECTION).updateOne(
      { _id: existing._id },
      {
        $set: {
          name: payload.name,
          mobile: payload.mobile,
          city: payload.city,
          country: payload.country,
          currentRole: payload.currentRole,
          organisation: payload.organisation,
          humansFirstInterest: payload.humansFirstInterest,
          emailConsent: {
            status: payload.emailConsent,
            timestamp: now,
            source: 'signup',
          },
          whatsappConsent: {
            status: payload.whatsappConsent,
            timestamp: now,
            source: 'signup',
          },
          accountStatus: 'active',
          emailVerifiedAt: now,
          joinedAt: existing.joinedAt || now,
          lastLoginAt: now,
          updatedAt: now,
          pendingSignup: false,
        },
      },
    )
    const updated = await findMemberById(existing._id.toString())
    if (!updated) throw new Error('Failed to activate member.')
    return updated
  }

  const doc: CommunityMember = {
    name: payload.name,
    email,
    emailVerifiedAt: now,
    mobile: payload.mobile,
    city: payload.city,
    country: payload.country,
    currentRole: payload.currentRole,
    organisation: payload.organisation,
    humansFirstInterest: payload.humansFirstInterest,
    emailConsent: {
      status: payload.emailConsent,
      timestamp: now,
      source: 'signup',
    },
    whatsappConsent: {
      status: payload.whatsappConsent,
      timestamp: now,
      source: 'signup',
    },
    accountStatus: 'active',
    joinedAt: now,
    lastLoginAt: now,
    createdAt: now,
    updatedAt: now,
    pendingSignup: false,
  }

  const result = await db.collection<CommunityMember>(COMMUNITY_MEMBERS_COLLECTION).insertOne(doc)
  return { ...doc, _id: result.insertedId }
}

export async function touchMemberLogin(id: ObjectId) {
  const db = await getCommunityDb()
  await db.collection(COMMUNITY_MEMBERS_COLLECTION).updateOne(
    { _id: id },
    { $set: { lastLoginAt: new Date(), updatedAt: new Date() } },
  )
}
