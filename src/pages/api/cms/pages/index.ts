import type { NextApiRequest, NextApiResponse } from 'next'
import { createLayoutFromTemplate } from '@/lib/cms/blocks'
import {
  ensureCmsIndexes,
  getCmsPagesCollection,
  listPages,
  toPagePublic,
} from '@/lib/cms/collections'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import type { CmsPage, CmsPageStatus, CmsPageTemplate } from '@/lib/cms/types'

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      await ensureCmsIndexes()
      const pages = await listPages()
      return res.status(200).json({ pages: pages.map(toPagePublic) })
    }

    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      await ensureCmsIndexes()

      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
      const template = (req.body?.template || 'blank') as CmsPageTemplate
      const status = (req.body?.status || 'draft') as CmsPageStatus
      const rawSlug = typeof req.body?.slug === 'string' ? req.body.slug : title
      const slug = slugify(rawSlug)

      if (!title || !slug) {
        return res.status(400).json({ error: 'Title and slug are required.' })
      }

      // Seeded special pages (home/faq) and existing app routes cannot be created here.
      const reservedSlugs = new Set([
        'home',
        'admin',
        'api',
        'book',
        'contact',
        'faq',
        'flipbook',
        'paris',
        'about-vineet-nayar',
        'audiobook',
        '_next',
        'uploads',
      ])
      if (reservedSlugs.has(slug)) {
        return res.status(400).json({
          error: `Slug "/${slug}" is reserved by the website. Choose another slug.`,
        })
      }

      const allowedTemplates: CmsPageTemplate[] = ['home', 'blank', 'faq', 'contact', 'content', 'event', 'audiobook']
      if (!allowedTemplates.includes(template)) {
        return res.status(400).json({ error: 'Invalid template.' })
      }

      const now = new Date()
      const layout = createLayoutFromTemplate(template)
      const eventBlock = layout.find((block) => block.blockType === 'eventMeta')
      const doc: CmsPage = {
        title,
        slug,
        template,
        status: status === 'published' ? 'published' : 'draft',
        seo: {
          title: typeof req.body?.seo?.title === 'string' ? req.body.seo.title : title,
          description: typeof req.body?.seo?.description === 'string' ? req.body.seo.description : '',
        },
        layout,
        eventMeta:
          template === 'event'
            ? {
                city: typeof eventBlock?.data.city === 'string' ? eventBlock.data.city : title,
                date: typeof eventBlock?.data.date === 'string' ? eventBlock.data.date : '',
                venue: typeof eventBlock?.data.venue === 'string' ? eventBlock.data.venue : '',
                heroImage: typeof eventBlock?.data.heroImage === 'string' ? eventBlock.data.heroImage : '',
                featured: Boolean(eventBlock?.data.featured),
              }
            : undefined,
        createdAt: now,
        updatedAt: now,
      }

      const pages = await getCmsPagesCollection()
      try {
        const result = await pages.insertOne(doc)
        return res.status(201).json({ page: toPagePublic({ ...doc, _id: result.insertedId }) })
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
          return res.status(409).json({ error: 'A page with this slug already exists.' })
        }
        throw error
      }
    }

    return methodNotAllowed(res, ['GET', 'POST'])
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process pages request'
    return res.status(500).json({ error: message })
  }
}
