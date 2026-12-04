import type { NextApiRequest, NextApiResponse } from 'next'
import { clearAdminSessionCookie } from '@/lib/adminAuth'

type SuccessResponse = {
  ok: true
}

type ErrorResponse = {
  error: string
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<SuccessResponse | ErrorResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  clearAdminSessionCookie(res)
  return res.status(200).json({ ok: true })
}
