import type { NextApiRequest, NextApiResponse } from 'next'
import type { WithId } from 'mongodb'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import { seedFaqPage, seedHomepagePage } from '@/lib/cms/seedHomepage'
import { toPagePublic } from '@/lib/cms/collections'
import type { CmsPage } from '@/lib/cms/types'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])

  try {
    const admin = await requireAdmin(req, res)
    if (!admin) return

    const force = req.body?.force === true
    const home = await seedHomepagePage(force)
    const faq = await seedFaqPage(force)

    return res.status(200).json({
      ok: true,
      home: {
        created: home.created,
        page: toPagePublic(home.page as WithId<CmsPage>),
      },
      faq: {
        created: faq.created,
        page: toPagePublic(faq.page as WithId<CmsPage>),
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to seed CMS'
    return res.status(500).json({ error: message })
  }
}
