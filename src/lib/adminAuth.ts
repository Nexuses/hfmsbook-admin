import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import type { IncomingMessage } from 'http'
import type { NextApiRequest, NextApiResponse } from 'next'
import { ObjectId, type WithId } from 'mongodb'
import { ADMIN_USERS_COLLECTION, getAdminDb } from './adminMongodb'

export const ADMIN_SESSION_COOKIE = 'hfms_admin_session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 12 // 12 hours

export type AdminUser = {
  email: string
  passwordHash: string
  passwordSalt: string
  name?: string
  createdAt: Date
  updatedAt: Date
}

export type AdminSession = {
  adminId: string
  email: string
  exp: number
}

function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret) {
    throw new Error('Missing ADMIN_SESSION_SECRET. Set it in .env.local.')
  }
  return secret
}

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

function signPayload(payload: string) {
  return createHash('sha256').update(`${payload}.${getSessionSecret()}`).digest('hex')
}

export function createSessionToken(admin: WithId<AdminUser>) {
  const session: AdminSession = {
    adminId: admin._id.toString(),
    email: admin.email,
    exp: Date.now() + SESSION_TTL_MS,
  }
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url')
  const signature = signPayload(payload)
  return `${payload}.${signature}`
}

export function parseSessionToken(token: string | undefined): AdminSession | null {
  if (!token) return null

  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null

  const expected = signPayload(payload)
  const left = Buffer.from(signature)
  const right = Buffer.from(expected)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AdminSession
    if (!session?.adminId || !session?.email || !session?.exp) return null
    if (session.exp < Date.now()) return null
    return session
  } catch {
    return null
  }
}

function readCookie(req: IncomingMessage | NextApiRequest, name: string) {
  const header = req.headers.cookie
  if (!header) return undefined

  const parts = header.split(';')
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=')
    if (rawKey === name) return decodeURIComponent(rest.join('='))
  }
  return undefined
}

export function getSessionFromRequest(req: IncomingMessage | NextApiRequest) {
  return parseSessionToken(readCookie(req, ADMIN_SESSION_COOKIE))
}

export function setAdminSessionCookie(res: NextApiResponse, token: string) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000)
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`,
  )
}

export function clearAdminSessionCookie(res: NextApiResponse) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
  )
}

export async function findAdminByEmail(email: string) {
  const db = await getAdminDb()
  return db.collection<AdminUser>(ADMIN_USERS_COLLECTION).findOne({ email: email.toLowerCase() })
}

export async function findAdminById(id: string) {
  if (!ObjectId.isValid(id)) return null
  const db = await getAdminDb()
  return db.collection<AdminUser>(ADMIN_USERS_COLLECTION).findOne({ _id: new ObjectId(id) })
}

export async function ensureAdminUser(email: string, password: string, name = 'Admin') {
  const normalizedEmail = email.trim().toLowerCase()
  const existing = await findAdminByEmail(normalizedEmail)
  if (existing) return existing

  const { hash, salt } = hashPassword(password)
  const now = new Date()
  const doc: AdminUser = {
    email: normalizedEmail,
    passwordHash: hash,
    passwordSalt: salt,
    name,
    createdAt: now,
    updatedAt: now,
  }

  const db = await getAdminDb()
  const result = await db.collection<AdminUser>(ADMIN_USERS_COLLECTION).insertOne(doc)
  return { ...doc, _id: result.insertedId }
}
