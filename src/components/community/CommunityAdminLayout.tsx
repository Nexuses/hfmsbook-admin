import Link from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'

const LOGO_URL =
  'https://nexuseslink2024.s3.us-east-2.amazonaws.com/logo-no-underline__1__1781528681003_960e.png'

export function CommunityAdminLayout({
  children,
  email,
  name,
}: {
  children: ReactNode
  email: string
  name: string | null
}) {
  const router = useRouter()

  async function logout() {
    await fetch('/api/community/admin/logout', { method: 'POST' })
    await router.replace('/community/admin')
  }

  return (
    <div className="hf-community hf-community-admin">
      <aside className="hf-community-sidebar" aria-label="Admin">
        <Link href="/community/admin/dashboard" className="hf-community-brand">
          <img src={LOGO_URL} alt="" />
          <span>Community admin</span>
        </Link>
        <nav>
          <Link href="/community/admin/dashboard" className="is-active">
            Dashboard
          </Link>
        </nav>
        <div className="hf-community-sidebar-foot">
          <p>{name || email}</p>
          <button type="button" className="hf-community-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="hf-community-admin-main">{children}</main>
    </div>
  )
}
