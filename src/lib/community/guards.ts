import type { GetServerSidePropsContext, Redirect } from 'next'
import type { NextApiRequest, NextApiResponse } from 'next'
import { findCommunityAdminById } from './adminAuth'
import { findMemberById } from './memberAuth'
import {
  getCommunityAdminSessionFromRequest,
  getCommunityMemberSessionFromRequest,
} from './session'

export type CommunityAdminPageProps = {
  email: string
  name: string | null
}

export type CommunityMemberPageProps = {
  email: string
  name: string
  memberId: string
}

type GateOk<T> = { ok: true; props: T }
type GateFail = { ok: false; redirect: Redirect }

export async function requireCommunityAdminPage(
  context: GetServerSidePropsContext,
): Promise<GateOk<CommunityAdminPageProps> | GateFail> {
  const session = getCommunityAdminSessionFromRequest(context.req)
  if (!session) {
    return { ok: false, redirect: { destination: '/community/admin', permanent: false } }
  }

  try {
    const admin = await findCommunityAdminById(session.adminId)
    if (!admin || !admin.active) {
      return { ok: false, redirect: { destination: '/community/admin', permanent: false } }
    }
    return {
      ok: true,
      props: { email: admin.email, name: admin.name || null },
    }
  } catch {
    return { ok: false, redirect: { destination: '/community/admin', permanent: false } }
  }
}

export async function requireCommunityMemberPage(
  context: GetServerSidePropsContext,
): Promise<GateOk<CommunityMemberPageProps> | GateFail> {
  const session = getCommunityMemberSessionFromRequest(context.req)
  if (!session) {
    return { ok: false, redirect: { destination: '/community/login', permanent: false } }
  }

  try {
    const member = await findMemberById(session.memberId)
    if (!member || member.accountStatus !== 'active') {
      return { ok: false, redirect: { destination: '/community/login', permanent: false } }
    }
    return {
      ok: true,
      props: {
        email: member.email,
        name: member.name,
        memberId: member._id.toString(),
      },
    }
  } catch {
    return { ok: false, redirect: { destination: '/community/login', permanent: false } }
  }
}

export async function requireCommunityAdminApi(req: NextApiRequest, res: NextApiResponse) {
  const session = getCommunityAdminSessionFromRequest(req)
  if (!session) {
    res.status(401).json({ error: 'Unauthorized' })
    return null
  }
  const admin = await findCommunityAdminById(session.adminId)
  if (!admin || !admin.active) {
    res.status(401).json({ error: 'Unauthorized' })
    return null
  }
  return admin
}

export async function requireCommunityMemberApi(req: NextApiRequest, res: NextApiResponse) {
  const session = getCommunityMemberSessionFromRequest(req)
  if (!session) {
    res.status(401).json({ error: 'Unauthorized' })
    return null
  }
  const member = await findMemberById(session.memberId)
  if (!member || member.accountStatus !== 'active') {
    res.status(401).json({ error: 'Unauthorized' })
    return null
  }
  return member
}
