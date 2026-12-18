import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState, type FormEvent } from 'react'
import { CommunityPublicLayout } from '@/components/community/CommunityPublicLayout'

export default function CommunitySignupPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())

    try {
      const response = await fetch('/api/community/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          emailConsent: form.get('emailConsent') === 'on',
          whatsappConsent: form.get('whatsappConsent') === 'on',
        }),
      })
      const data = (await response.json()) as { ok?: boolean; error?: string; email?: string }
      if (!response.ok || !data.ok || !data.email) {
        setError(data.error || 'Unable to start signup.')
        return
      }
      await router.push({
        pathname: '/community/verify-otp',
        query: { email: data.email, purpose: 'signup' },
      })
    } catch {
      setError('Unable to start signup. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Head>
        <title>Join the Community | Humans First</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <CommunityPublicLayout>
        <section className="hf-community-card">
          <h1>Join the community</h1>
          <p>Create your member profile. We will email you a one-time code to verify.</p>
          <form className="hf-community-form" onSubmit={onSubmit}>
            {error ? <p className="hf-community-error">{error}</p> : null}
            <label className="hf-community-honeypot" aria-hidden="true">
              Company
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <label className="hf-community-field">
              <span>Full name</span>
              <input name="name" required maxLength={120} autoComplete="name" />
            </label>
            <label className="hf-community-field">
              <span>Email</span>
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label className="hf-community-field">
              <span>Mobile (optional for OTP)</span>
              <input name="mobile" type="tel" autoComplete="tel" />
            </label>
            <label className="hf-community-field">
              <span>City</span>
              <input name="city" required maxLength={100} autoComplete="address-level2" />
            </label>
            <label className="hf-community-field">
              <span>Country</span>
              <input name="country" required maxLength={100} autoComplete="country-name" />
            </label>
            <label className="hf-community-field">
              <span>Current role</span>
              <input name="currentRole" required maxLength={120} />
            </label>
            <label className="hf-community-field">
              <span>Organisation (optional)</span>
              <input name="organisation" maxLength={160} autoComplete="organization" />
            </label>
            <label className="hf-community-field">
              <span>What do you want from Humans First?</span>
              <textarea name="humansFirstInterest" required maxLength={400} />
            </label>
            <label className="hf-community-check">
              <input name="emailConsent" type="checkbox" />
              <span>I agree to receive email updates from Humans First.</span>
            </label>
            <label className="hf-community-check">
              <input name="whatsappConsent" type="checkbox" />
              <span>I agree to receive WhatsApp updates (when available).</span>
            </label>
            <button className="hf-community-btn hf-community-btn-primary" type="submit" disabled={loading}>
              {loading ? 'Sending code…' : 'Continue with email OTP'}
            </button>
          </form>
          <p className="hf-community-muted">
            Already a member? <Link href="/community/login">Log in</Link>
          </p>
        </section>
      </CommunityPublicLayout>
    </>
  )
}
