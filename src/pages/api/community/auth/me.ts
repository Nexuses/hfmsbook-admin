import type { NextApiRequest, NextApiResponse } from 'next'
import { requireCommunityMemberApi } from '@/lib/community/guards'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const member = await requireCommunityMemberApi(req, res)
  if (!member) return

  return res.status(200).json({
    ok: true,
    member: {
      id: member._id.toString(),
      email: member.email,
      name: member.name,
      city: member.city,
      country: member.country,
      accountStatus: member.accountStatus,
    },
  })
}
