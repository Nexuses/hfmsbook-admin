import Link from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'

const ADMIN_LOGO_URL =
  'https://nexuseslink2024.s3.us-east-2.amazonaws.com/logo-no-underline__1__1781528681003_960e.png'

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', exact: true },
  { href: '/admin/pages', label: 'Pages' },
  { href: '/admin/submissions', label: 'Submissions' },
  { href: '/admin/wall', label: 'The Wall' },
  { href: '/admin/media', label: 'Media' },
  { href: '/admin/settings', label: 'Menus' },
]

type AdminChromeProps = {
  title: string
  subtitle?: string
  email?: string | null
  children: ReactNode
  actions?: ReactNode
}

export function AdminChrome({ title, subtitle, email, children, actions }: AdminChromeProps) {
  const router = useRouter()

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' })
    router.push('/admin')
  }

  return (
    <div className="cms-shell">
      <aside className="cms-sidebar">
        <div className="cms-sidebar-brand">
          <img src={ADMIN_LOGO_URL} alt="HFMS" className="cms-sidebar-logo" />
        </div>
        <nav className="cms-nav">
          {NAV.map((item) => {
            const active = item.exact
              ? router.pathname === item.href
              : router.pathname === item.href || router.pathname.startsWith(`${item.href}/`)
            return (
              <Link key={item.href} href={item.href} className={`cms-nav-link${active ? ' is-active' : ''}`}>
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="cms-sidebar-foot">
          <p className="cms-sidebar-email">{email || 'Admin'}</p>
          <button type="button" className="cms-ghost-btn" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>

      <div className="cms-main">
        <header className="cms-topbar">
          <div>
            <h1>{title}</h1>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {actions ? <div className="cms-topbar-actions">{actions}</div> : null}
        </header>
        <div className="cms-content">{children}</div>
      </div>
    </div>
  )
}
