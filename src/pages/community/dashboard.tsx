import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { CommunityMemberLayout } from '@/components/community/CommunityMemberLayout'
import {
  requireCommunityMemberPage,
  type CommunityMemberPageProps,
} from '@/lib/community/guards'

export default function CommunityDashboardPage({ name, email }: CommunityMemberPageProps) {
  return (
    <>
      <Head>
        <title>Dashboard | Humans First Community</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <CommunityMemberLayout name={name}>
        <section className="hf-community-card" style={{ margin: 0, maxWidth: 720 }}>
          <h1>Welcome, {name.split(' ')[0] || name}</h1>
          <p>
            You are signed in as <strong>{email}</strong>. This is your member home — more community
            features (profile, directory, Ask Vineet) will land here next.
          </p>
        </section>
      </CommunityMemberLayout>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<CommunityMemberPageProps> = async (context) => {
  const gate = await requireCommunityMemberPage(context)
  if (!gate.ok) return { redirect: gate.redirect }
  return { props: gate.props }
}
