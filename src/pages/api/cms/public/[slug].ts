import type { NextApiRequest, NextApiResponse } from 'next'
import { findPageBySlug, toPagePublic } from '@/lib/cms/collections'
import { methodNotAllowed } from '@/lib/cms/requireAdmin'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])

  const slug = typeof req.query.slug === 'string' ? req.query.slug : ''
  if (!slug) return res.status(400).json({ error: 'Slug is required.' })

  try {
    const page = await findPageBySlug(slug)
    if (!page || page.status !== 'published') {
      return res.status(404).json({ error: 'Page not found.' })
    }

    return res.status(200).json({ page: toPagePublic(page) })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load page'
    return res.status(500).json({ error: message })
  }
}
