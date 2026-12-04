import type { NextApiRequest, NextApiResponse } from 'next'
import { methodNotAllowed } from '@/lib/cms/requireAdmin'
import { loadSiteSettings } from '@/lib/cms/siteSettings'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method !== 'GET') {
      return methodNotAllowed(res, ['GET'])
    }

    res.setHeader('Cache-Control', 'no-store, must-revalidate')
    const settings = await loadSiteSettings()
    return res.status(200).json({ settings })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load settings'
    return res.status(500).json({ error: message })
  }
}
