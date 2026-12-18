import type { NextApiRequest, NextApiResponse } from 'next'
import { clearCommunityMemberSessionCookie } from '@/lib/community/session'

export default function handler(req: NextApiRequest, res: NextApiResponse<{ ok: true } | { error: string }>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  clearCommunityMemberSessionCookie(res)
  return res.status(200).json({ ok: true })
}
