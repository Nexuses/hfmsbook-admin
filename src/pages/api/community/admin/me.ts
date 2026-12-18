import type { NextApiRequest, NextApiResponse } from 'next'
import { requireCommunityAdminApi } from '@/lib/community/guards'
import { countMembers } from '@/lib/community/memberAuth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const admin = await requireCommunityAdminApi(req, res)
  if (!admin) return

  const counts = await countMembers()
  return res.status(200).json({
    ok: true,
    admin: {
      email: admin.email,
      name: admin.name || null,
      role: admin.role,
    },
    stats: counts,
  })
}
