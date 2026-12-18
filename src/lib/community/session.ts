import { createHash, timingSafeEqual } from 'crypto'
import type { IncomingMessage } from 'http'
import type { NextApiRequest, NextApiResponse } from 'next'
import type { CommunityAdminSession, CommunityMemberSession } from './types'

export const COMMUNITY_ADMIN_SESSION_COOKIE = 'hfms_community_admin_session'
export const COMMUNITY_MEMBER_SESSION_COOKIE = 'hfms_community_member_session'

const SESSION_TTL_MS = 1000 * 60 * 60 * 12 // 12 hours

function getSessionSecret(kind: 'admin' | 'member') {
  const dedicated = process.env.COMMUNITY_SESSION_SECRET?.trim()
  const fallback = process.env.ADMIN_SESSION_SECRET?.trim()
  const secret = dedicated || fallback
  if (!secret) {
    throw new Error('Missing COMMUNITY_SESSION_SECRET (or ADMIN_SESSION_SECRET) in .env.local.')
  }
  // Purpose prefix so admin/member tokens cannot be swapped even with the same secret.
  return `${secret}::community:${kind}`
}

function signPayload(payload: string, kind: 'admin' | 'member') {
  return createHash('sha256').update(`${payload}.${getSessionSecret(kind)}`).digest('hex')
}

export function createSignedToken(session: CommunityAdminSession | CommunityMemberSession, kind: 'admin' | 'member') {
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url')
  const signature = signPayload(payload, kind)
  return `${payload}.${signature}`
}

function parseSignedToken<T extends CommunityAdminSession | CommunityMemberSession>(
  token: string | undefined,
  kind: 'admin' | 'member',
): T | null {
  if (!token) return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null

  const expected = signPayload(payload, kind)
  const left = Buffer.from(signature)
  const right = Buffer.from(expected)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T
    if (!session?.email || !session?.exp) return null
    if (session.exp < Date.now()) return null
    return session
  } catch {
    return null
  }
}

export function readCookie(req: IncomingMessage | NextApiRequest, name: string) {
  const header = req.headers.cookie
  if (!header) return undefined
  for (const part of header.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=')
    if (rawKey === name) return decodeURIComponent(rest.join('='))
  }
  return undefined
}

export function createAdminSessionToken(adminId: string, email: string) {
  return createSignedToken(
    { adminId, email, exp: Date.now() + SESSION_TTL_MS } satisfies CommunityAdminSession,
    'admin',
  )
}

export function createMemberSessionToken(memberId: string, email: string) {
  return createSignedToken(
    { memberId, email, exp: Date.now() + SESSION_TTL_MS } satisfies CommunityMemberSession,
    'member',
  )
}

export function parseAdminSessionToken(token: string | undefined) {
  const session = parseSignedToken<CommunityAdminSession>(token, 'admin')
  if (!session?.adminId) return null
  return session
}

export function parseMemberSessionToken(token: string | undefined) {
  const session = parseSignedToken<CommunityMemberSession>(token, 'member')
  if (!session?.memberId) return null
  return session
}

export function getCommunityAdminSessionFromRequest(req: IncomingMessage | NextApiRequest) {
  return parseAdminSessionToken(readCookie(req, COMMUNITY_ADMIN_SESSION_COOKIE))
}

export function getCommunityMemberSessionFromRequest(req: IncomingMessage | NextApiRequest) {
  return parseMemberSessionToken(readCookie(req, COMMUNITY_MEMBER_SESSION_COOKIE))
}

function setCookie(res: NextApiResponse, name: string, value: string, maxAge: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  const existing = res.getHeader('Set-Cookie')
  const next = `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
  if (!existing) {
    res.setHeader('Set-Cookie', next)
    return
  }
  const list = Array.isArray(existing) ? existing.map(String) : [String(existing)]
  res.setHeader('Set-Cookie', [...list, next])
}

export function setCommunityAdminSessionCookie(res: NextApiResponse, token: string) {
  setCookie(res, COMMUNITY_ADMIN_SESSION_COOKIE, token, Math.floor(SESSION_TTL_MS / 1000))
}

export function clearCommunityAdminSessionCookie(res: NextApiResponse) {
  setCookie(res, COMMUNITY_ADMIN_SESSION_COOKIE, '', 0)
}

export function setCommunityMemberSessionCookie(res: NextApiResponse, token: string) {
  setCookie(res, COMMUNITY_MEMBER_SESSION_COOKIE, token, Math.floor(SESSION_TTL_MS / 1000))
}

export function clearCommunityMemberSessionCookie(res: NextApiResponse) {
  setCookie(res, COMMUNITY_MEMBER_SESSION_COOKIE, '', 0)
}
