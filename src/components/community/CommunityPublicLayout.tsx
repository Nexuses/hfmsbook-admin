import Link from 'next/link'
import type { ReactNode } from 'react'

const LOGO_URL =
  'https://nexuseslink2024.s3.us-east-2.amazonaws.com/logo-no-underline__1__1781528681003_960e.png'

export function CommunityPublicLayout({
  children,
  bare = false,
}: {
  children: ReactNode
  bare?: boolean
}) {
  return (
    <div className={`hf-community${bare ? ' is-bare' : ''}`}>
      <header className="hf-community-top">
        <Link href="/community" className="hf-community-brand" aria-label="Humans First Community">
          <img src={LOGO_URL} alt="" />
          <span>Community</span>
        </Link>
        {!bare ? (
          <nav className="hf-community-top-nav" aria-label="Community">
            <Link href="/community/login">Log in</Link>
            <Link className="hf-community-btn hf-community-btn-primary" href="/community/signup">
              Join
            </Link>
          </nav>
        ) : null}
      </header>
      <main className="hf-community-main">{children}</main>
    </div>
  )
}
