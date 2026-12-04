import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { useRouter } from 'next/router'
import { useState, type FormEvent } from 'react'
import { findAdminById, getSessionFromRequest } from '@/lib/adminAuth'

const ADMIN_LOGO_URL =
  'https://nexuseslink2024.s3.us-east-2.amazonaws.com/logo-no-underline__1__1781528681003_960e.png'

type AdminLoginProps = {
  authenticated: boolean
}

export default function AdminLoginPage({ authenticated }: AdminLoginProps) {
  const router = useRouter()
  const [loginEmail, setLoginEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (authenticated) {
    return null
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password }),
      })

      const data = (await response.json()) as { ok?: boolean; error?: string }

      if (!response.ok || !data.ok) {
        setError(data.error || 'Unable to sign in.')
        return
      }

      await router.replace('/admin/dashboard')
    } catch {
      setError('Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Head>
        <title>Admin Login | HFMS</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <div className="admin-page">
        <div className="admin-shell">
          <div className="admin-brand-block">
            <img className="admin-logo" src={ADMIN_LOGO_URL} alt="HFMS" />
          </div>

          <section className="admin-card">
            <h1>Admin login</h1>
            <p>Sign in to manage the Humans First website.</p>

            <form className="admin-form" onSubmit={handleLogin}>
              {error ? <p className="admin-error">{error}</p> : null}

              <label className="admin-field" htmlFor="admin-email">
                <span>Email</span>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@hfmsbook.com"
                  value={loginEmail}
                  onChange={(event) => setLoginEmail(event.target.value)}
                  required
                />
              </label>

              <label className="admin-field" htmlFor="admin-password">
                <span>Password</span>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>

              <button type="submit" className="admin-submit" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<AdminLoginProps> = async ({ req }) => {
  try {
    const session = getSessionFromRequest(req)
    if (!session) {
      return { props: { authenticated: false } }
    }

    const admin = await findAdminById(session.adminId)
    if (!admin) {
      return { props: { authenticated: false } }
    }

    return {
      redirect: {
        destination: '/admin/dashboard',
        permanent: false,
      },
    }
  } catch {
    return { props: { authenticated: false } }
  }
}
