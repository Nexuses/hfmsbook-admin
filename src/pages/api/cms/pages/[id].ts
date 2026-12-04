import type { NextApiRequest, NextApiResponse } from 'next'
import { ObjectId } from 'mongodb'
import {
  findPageById,
  getCmsPagesCollection,
  toPagePublic,
} from '@/lib/cms/collections'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import type { CmsBlock, CmsPageStatus } from '@/lib/cms/types'

function isBlock(value: unknown): value is CmsBlock {
  if (!value || typeof value !== 'object') return false
  const block = value as CmsBlock
  return (
    typeof block.id === 'string' &&
    typeof block.blockType === 'string' &&
    typeof block.label === 'string' &&
    typeof block.enabled === 'boolean' &&
    typeof block.data === 'object' &&
    block.data !== null
  )
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = typeof req.query.id === 'string' ? req.query.id : ''
  if (!id || !ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid page id.' })
  }

  try {
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      const page = await findPageById(id)
      if (!page) return res.status(404).json({ error: 'Page not found.' })
      return res.status(200).json({ page: toPagePublic(page) })
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      const existing = await findPageById(id)
      if (!existing) return res.status(404).json({ error: 'Page not found.' })

      const updates: Record<string, unknown> = { updatedAt: new Date() }

      if (typeof req.body?.title === 'string' && req.body.title.trim()) {
        updates.title = req.body.title.trim()
      }

      if (typeof req.body?.slug === 'string' && req.body.slug.trim()) {
        const nextSlug = req.body.slug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
        if (!nextSlug) {
          return res.status(400).json({ error: 'Invalid slug.' })
        }
        if (nextSlug !== existing.slug) {
          const pages = await getCmsPagesCollection()
          const clash = await pages.findOne({ slug: nextSlug, _id: { $ne: existing._id } })
          if (clash) {
            return res.status(409).json({ error: 'Slug already in use.' })
          }
          updates.slug = nextSlug
        }
      }

      if (req.body?.status === 'draft' || req.body?.status === 'published') {
        updates.status = req.body.status as CmsPageStatus
      }

      if (req.body?.seo && typeof req.body.seo === 'object') {
        updates.seo = {
          title: typeof req.body.seo.title === 'string' ? req.body.seo.title : existing.seo?.title,
          description:
            typeof req.body.seo.description === 'string'
              ? req.body.seo.description
              : existing.seo?.description,
        }
      }

      if (req.body?.eventMeta && typeof req.body.eventMeta === 'object') {
        const meta = req.body.eventMeta as Record<string, unknown>
        updates.eventMeta = {
          city: typeof meta.city === 'string' ? meta.city : existing.eventMeta?.city || '',
          date: typeof meta.date === 'string' ? meta.date : existing.eventMeta?.date || '',
          venue: typeof meta.venue === 'string' ? meta.venue : existing.eventMeta?.venue || '',
          heroImage:
            typeof meta.heroImage === 'string' ? meta.heroImage : existing.eventMeta?.heroImage || '',
          featured: Boolean(meta.featured),
        }
      }

      if (Array.isArray(req.body?.layout)) {
        if (!req.body.layout.every(isBlock)) {
          return res.status(400).json({ error: 'Invalid layout payload.' })
        }
        updates.layout = req.body.layout as CmsBlock[]

        // Keep searchable eventMeta in sync with the eventMeta block when present.
        const eventBlock = (req.body.layout as CmsBlock[]).find((block) => block.blockType === 'eventMeta')
        if (eventBlock) {
          const meta = eventBlock.data || {}
          updates.eventMeta = {
            city: typeof meta.city === 'string' ? meta.city : '',
            date: typeof meta.date === 'string' ? meta.date : '',
            venue: typeof meta.venue === 'string' ? meta.venue : '',
            heroImage: typeof meta.heroImage === 'string' ? meta.heroImage : '',
            featured: Boolean(meta.featured),
          }
        }
      }

      const pages = await getCmsPagesCollection()
      await pages.updateOne({ _id: new ObjectId(id) }, { $set: updates })
      const page = await findPageById(id)
      return res.status(200).json({ page: page ? toPagePublic(page) : null })
    }

    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      const pages = await getCmsPagesCollection()
      const result = await pages.deleteOne({ _id: new ObjectId(id) })
      if (!result.deletedCount) return res.status(404).json({ error: 'Page not found.' })
      return res.status(200).json({ ok: true })
    }

    return methodNotAllowed(res, ['GET', 'PUT', 'PATCH', 'DELETE'])
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process page request'
    return res.status(500).json({ error: message })
  }
}
