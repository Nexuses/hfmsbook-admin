import { createHash, randomInt, timingSafeEqual } from 'crypto'
import type { WithId } from 'mongodb'
import {
  COMMUNITY_OTPS_COLLECTION,
  ensureCommunityIndexes,
  getCommunityDb,
} from './mongodb'
import type { CommunityOtp, OtpPurpose } from './types'

export const OTP_TTL_MS = 10 * 60 * 1000
export const OTP_RESEND_COOLDOWN_MS = 45 * 1000
export const OTP_MAX_ATTEMPTS = 5

export function generateOtpCode() {
  return String(randomInt(100000, 1000000))
}

export function hashOtpCode(code: string) {
  return createHash('sha256').update(code.trim()).digest('hex')
}

export function verifyOtpCode(code: string, codeHash: string) {
  const left = Buffer.from(hashOtpCode(code), 'hex')
  const right = Buffer.from(codeHash, 'hex')
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export type SignupPayload = NonNullable<CommunityOtp['signupPayload']>

export async function createOtpRecord(input: {
  destination: string
  purpose: OtpPurpose
  signupPayload?: SignupPayload
}) {
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  const destination = input.destination.trim().toLowerCase()
  const code = generateOtpCode()
  const now = new Date()

  // Invalidate prior unconsumed OTPs for this destination+purpose.
  await db.collection(COMMUNITY_OTPS_COLLECTION).updateMany(
    { destination, purpose: input.purpose, consumedAt: { $exists: false } },
    { $set: { consumedAt: now } },
  )

  const doc: CommunityOtp = {
    destination,
    purpose: input.purpose,
    codeHash: hashOtpCode(code),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    attemptCount: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    resendAvailableAt: new Date(now.getTime() + OTP_RESEND_COOLDOWN_MS),
    createdAt: now,
    ...(input.signupPayload ? { signupPayload: input.signupPayload } : {}),
  }

  const result = await db.collection<CommunityOtp>(COMMUNITY_OTPS_COLLECTION).insertOne(doc)
  return { code, otpId: result.insertedId.toString(), expiresAt: doc.expiresAt, resendAvailableAt: doc.resendAvailableAt }
}

export async function findLatestActiveOtp(
  destination: string,
  purpose: OtpPurpose,
): Promise<WithId<CommunityOtp> | null> {
  await ensureCommunityIndexes()
  const db = await getCommunityDb()
  return db.collection<CommunityOtp>(COMMUNITY_OTPS_COLLECTION).findOne(
    {
      destination: destination.trim().toLowerCase(),
      purpose,
      consumedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    { sort: { createdAt: -1 } },
  )
}

export async function consumeOtp(otpId: import('mongodb').ObjectId) {
  const db = await getCommunityDb()
  await db.collection(COMMUNITY_OTPS_COLLECTION).updateOne(
    { _id: otpId },
    { $set: { consumedAt: new Date() } },
  )
}

export async function incrementOtpAttempts(otpId: import('mongodb').ObjectId) {
  const db = await getCommunityDb()
  await db.collection(COMMUNITY_OTPS_COLLECTION).updateOne({ _id: otpId }, { $inc: { attemptCount: 1 } })
}
