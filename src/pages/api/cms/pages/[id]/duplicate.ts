import type { NextApiRequest, NextApiResponse } from 'next'
import { ObjectId } from 'mongodb'
import { randomBytes } from 'crypto'
import {
  findPageById,
  getCmsPagesCollection,
  toPagePublic,
} from '@/lib/cms/collections'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import type { CmsBlock, CmsPage } from '@/lib/cms/types'

function cloneBlocks(layout: CmsBlock[]): CmsBlock[] {
  return layout.map((block) => ({
    ...structuredClone(block),
    id: `blk_${Date.now().toString(36)}_${randomBytes(4).toString('hex')}`,
  }))
}

async function uniqueCopySlug(baseSlug: string) {
  const pages = await getCmsPagesCollection()
  let candidate = `${baseSlug}-copy`
  let n = 2
  while (await pages.findOne({ slug: candidate })) {
    candidate = `${baseSlug}-copy-${n}`
    n += 1
    if (n > 50) {
      candidate = `${baseSlug}-copy-${Date.now().toString(36)}`
      break
    }
  }
  return candidate
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = typeof req.query.id === 'string' ? req.query.id : ''
  if (!id || !ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid page id.' })
  }

  try {
    if (req.method !== 'POST') {
      return methodNotAllowed(res, ['POST'])
    }

    const admin = await requireAdmin(req, res)
    if (!admin) return

    const source = await findPageById(id)
    if (!source) return res.status(404).json({ error: 'Page not found.' })

    const now = new Date()
    const slug = await uniqueCopySlug(source.slug)
    const doc: CmsPage = {
      title: `${source.title} (copy)`,
      slug,
      template: source.template,
      status: 'draft',
      seo: {
        title: source.seo?.title ? `${source.seo.title} (copy)` : `${source.title} (copy)`,
        description: source.seo?.description || '',
      },
      layout: cloneBlocks(source.layout || []),
      eventMeta: source.eventMeta ? structuredClone(source.eventMeta) : undefined,
      createdAt: now,
      updatedAt: now,
    }

    const pages = await getCmsPagesCollection()
    const result = await pages.insertOne(doc)
    return res.status(201).json({ page: toPagePublic({ ...doc, _id: result.insertedId }) })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to duplicate page'
    return res.status(500).json({ error: message })
  }
}
