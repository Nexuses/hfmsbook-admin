import Link from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'

const LOGO_URL =
  'https://nexuseslink2024.s3.us-east-2.amazonaws.com/logo-no-underline__1__1781528681003_960e.png'

export function CommunityMemberLayout({
  children,
  name,
}: {
  children: ReactNode
  name: string
}) {
  const router = useRouter()

  async function logout() {
    await fetch('/api/community/auth/logout', { method: 'POST' })
    await router.replace('/community/login')
  }

  return (
    <div className="hf-community hf-community-member">
      <header className="hf-community-top">
        <Link href="/community/dashboard" className="hf-community-brand">
          <img src={LOGO_URL} alt="" />
          <span>Member portal</span>
        </Link>
        <div className="hf-community-top-nav">
          <span className="hf-community-user">{name}</span>
          <button type="button" className="hf-community-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="hf-community-main">{children}</main>
    </div>
  )
}
