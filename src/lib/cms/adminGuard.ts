import type { GetServerSidePropsContext, Redirect } from 'next'
import { findAdminById, getSessionFromRequest } from '@/lib/adminAuth'

export type AdminSessionProps = {
  email: string
  name: string | null
}

type AdminGateResult =
  | {
      ok: true
      props: AdminSessionProps
    }
  | {
      ok: false
      redirect: Redirect
    }

export async function requireAdminPage(context: GetServerSidePropsContext): Promise<AdminGateResult> {
  const session = getSessionFromRequest(context.req)
  if (!session) {
    return {
      ok: false,
      redirect: {
        destination: '/admin',
        permanent: false,
      },
    }
  }

  try {
    const admin = await findAdminById(session.adminId)
    if (!admin) {
      return {
        ok: false,
        redirect: {
          destination: '/admin',
          permanent: false,
        },
      }
    }

    return {
      ok: true,
      props: {
        email: admin.email,
        name: admin.name || null,
      },
    }
  } catch {
    return {
      ok: false,
      redirect: {
        destination: '/admin',
        permanent: false,
      },
    }
  }
}
