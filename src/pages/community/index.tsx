import Head from 'next/head'
import Link from 'next/link'
import { CommunityPublicLayout } from '@/components/community/CommunityPublicLayout'

export default function CommunityLandingPage() {
  return (
    <>
      <Head>
        <title>Humans First Community</title>
        <meta
          name="description"
          content="Join the Humans First global community — connect, learn, and stay inspired."
        />
      </Head>
      <CommunityPublicLayout>
        <section className="hf-community-hero">
          <h1>
            Humans First
            <br />
            <span className="hand-highlight">Community</span>
          </h1>
          <p>
            A global network of people putting humans first in the age of AI. Join to connect with
            members, follow the conversation, and take part in the movement.
          </p>
          <div className="hf-community-cta-row">
            <Link className="hf-community-btn hf-community-btn-primary" href="/community/signup">
              Join the community
            </Link>
            <Link className="hf-community-btn" href="/community/login">
              Already a member? Log in
            </Link>
          </div>
        </section>
      </CommunityPublicLayout>
    </>
  )
}
