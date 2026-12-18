import Head from 'next/head'
import type { GetServerSideProps } from 'next'
import { CommunityAdminLayout } from '@/components/community/CommunityAdminLayout'
import {
  requireCommunityAdminPage,
  type CommunityAdminPageProps,
} from '@/lib/community/guards'
import { countMembers } from '@/lib/community/memberAuth'

type Props = CommunityAdminPageProps & {
  stats: { total: number; active: number; pending: number }
}

export default function CommunityAdminDashboardPage({ email, name, stats }: Props) {
  return (
    <>
      <Head>
        <title>Community Admin Dashboard | Humans First</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <CommunityAdminLayout email={email} name={name}>
        <h1>Dashboard</h1>
        <p>Overview of community membership. Member management tools come next.</p>
        <div className="hf-community-stats">
          <div className="hf-community-stat">
            <strong>{stats.total}</strong>
            <span>Total members</span>
          </div>
          <div className="hf-community-stat">
            <strong>{stats.active}</strong>
            <span>Active</span>
          </div>
          <div className="hf-community-stat">
            <strong>{stats.pending}</strong>
            <span>Pending</span>
          </div>
        </div>
      </CommunityAdminLayout>
    </>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const gate = await requireCommunityAdminPage(context)
  if (!gate.ok) return { redirect: gate.redirect }

  try {
    const stats = await countMembers()
    return { props: { ...gate.props, stats } }
  } catch {
    return { props: { ...gate.props, stats: { total: 0, active: 0, pending: 0 } } }
  }
}
