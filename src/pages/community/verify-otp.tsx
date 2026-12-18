import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState, type FormEvent } from 'react'
import { CommunityPublicLayout } from '@/components/community/CommunityPublicLayout'

export default function CommunityVerifyOtpPage() {
  const router = useRouter()
  const email = typeof router.query.email === 'string' ? router.query.email : ''
  const purpose = router.query.purpose === 'signup' ? 'signup' : 'login'
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (!router.isReady) return
    if (!email) {
      void router.replace(purpose === 'signup' ? '/community/signup' : '/community/login')
    }
  }, [router, email, purpose])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      const response = await fetch('/api/community/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose, code }),
      })
      const data = (await response.json()) as { ok?: boolean; error?: string }
      if (!response.ok || !data.ok) {
        setError(data.error || 'Verification failed.')
        return
      }
      await router.replace('/community/dashboard')
    } catch {
      setError('Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function resend() {
    setError('')
    setInfo('')
    setResending(true)
    try {
      const response = await fetch('/api/community/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose }),
      })
      const data = (await response.json()) as { ok?: boolean; error?: string }
      if (!response.ok || !data.ok) {
        setError(data.error || 'Unable to resend code.')
        return
      }
      setInfo('A new code has been sent if this email can receive one.')
    } catch {
      setError('Unable to resend code.')
    } finally {
      setResending(false)
    }
  }

  return (
    <>
      <Head>
        <title>Verify OTP | Humans First Community</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <CommunityPublicLayout bare>
        <section className="hf-community-card">
          <h1>Enter verification code</h1>
          <p>
            We sent a 6-digit code to <strong>{email || 'your email'}</strong>.
          </p>
          <form className="hf-community-form" onSubmit={onSubmit}>
            {error ? <p className="hf-community-error">{error}</p> : null}
            {info ? <p className="hf-community-muted">{info}</p> : null}
            <label className="hf-community-field">
              <span>One-time code</span>
              <input
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </label>
            <button className="hf-community-btn hf-community-btn-primary" type="submit" disabled={loading}>
              {loading ? 'Verifying…' : 'Verify and continue'}
            </button>
            <button className="hf-community-btn" type="button" onClick={resend} disabled={resending || !email}>
              {resending ? 'Sending…' : 'Resend code'}
            </button>
          </form>
          <p className="hf-community-muted">
            <Link href={purpose === 'signup' ? '/community/signup' : '/community/login'}>Go back</Link>
          </p>
        </section>
      </CommunityPublicLayout>
    </>
  )
}
