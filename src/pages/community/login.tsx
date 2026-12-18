import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { useRouter } from 'next/router'
import { useState, type FormEvent } from 'react'
import { CommunityPublicLayout } from '@/components/community/CommunityPublicLayout'
import { findMemberById } from '@/lib/community/memberAuth'
import { getCommunityMemberSessionFromRequest } from '@/lib/community/session'

type Props = { authenticated: boolean }

export default function CommunityLoginPage({ authenticated }: Props) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (authenticated) return null

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/community/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website: '' }),
      })
      const data = (await response.json()) as { ok?: boolean; error?: string; email?: string }
      if (!response.ok || !data.ok || !data.email) {
        setError(data.error || 'Unable to send code.')
        return
      }
      await router.push({
        pathname: '/community/verify-otp',
        query: { email: data.email, purpose: 'login' },
      })
    } catch {
      setError('Unable to send code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Head>
        <title>Member Login | Humans First Community</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <CommunityPublicLayout>
        <section className="hf-community-card">
          <h1>Member login</h1>
          <p>Enter your email and we will send a one-time verification code. No password needed.</p>
          <form className="hf-community-form" onSubmit={onSubmit}>
            {error ? <p className="hf-community-error">{error}</p> : null}
            <label className="hf-community-honeypot" aria-hidden="true">
              Company
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <label className="hf-community-field">
              <span>Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <button className="hf-community-btn hf-community-btn-primary" type="submit" disabled={loading}>
              {loading ? 'Sending code…' : 'Send login code'}
            </button>
          </form>
          <p className="hf-community-muted">
            New here? <Link href="/community/signup">Join the community</Link>
          </p>
        </section>
      </CommunityPublicLayout>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req }) => {
  try {
    const session = getCommunityMemberSessionFromRequest(req)
    if (!session) return { props: { authenticated: false } }
    const member = await findMemberById(session.memberId)
    if (!member || member.accountStatus !== 'active') return { props: { authenticated: false } }
    return { redirect: { destination: '/community/dashboard', permanent: false } }
  } catch {
    return { props: { authenticated: false } }
  }
}
