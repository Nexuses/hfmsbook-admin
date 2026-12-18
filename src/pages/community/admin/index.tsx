import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { useRouter } from 'next/router'
import { useState, type FormEvent } from 'react'
import { CommunityPublicLayout } from '@/components/community/CommunityPublicLayout'
import { findCommunityAdminById } from '@/lib/community/adminAuth'
import { getCommunityAdminSessionFromRequest } from '@/lib/community/session'

type Props = { authenticated: boolean }

export default function CommunityAdminLoginPage({ authenticated }: Props) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (authenticated) return null

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/community/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = (await response.json()) as { ok?: boolean; error?: string }
      if (!response.ok || !data.ok) {
        setError(data.error || 'Unable to sign in.')
        return
      }
      await router.replace('/community/admin/dashboard')
    } catch {
      setError('Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Head>
        <title>Community Admin Login | Humans First</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <CommunityPublicLayout bare>
        <section className="hf-community-card">
          <h1>Community admin</h1>
          <p>Sign in to manage members and community operations. Separate from the website CMS admin.</p>
          <form className="hf-community-form" onSubmit={onSubmit}>
            {error ? <p className="hf-community-error">{error}</p> : null}
            <label className="hf-community-field">
              <span>Email</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="hf-community-field">
              <span>Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <button className="hf-community-btn hf-community-btn-primary" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </section>
      </CommunityPublicLayout>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req }) => {
  try {
    const session = getCommunityAdminSessionFromRequest(req)
    if (!session) return { props: { authenticated: false } }
    const admin = await findCommunityAdminById(session.adminId)
    if (!admin || !admin.active) return { props: { authenticated: false } }
    return { redirect: { destination: '/community/admin/dashboard', permanent: false } }
  } catch {
    return { props: { authenticated: false } }
  }
}
