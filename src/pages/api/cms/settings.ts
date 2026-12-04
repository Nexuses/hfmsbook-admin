import type { NextApiRequest, NextApiResponse } from 'next'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import { getOrCreateSiteSettings, saveSiteSettings } from '@/lib/cms/siteSettings'
import { toSiteSettingsPublic } from '@/lib/cms/collections'
import type { CmsCommunitySignup, CmsFooterLink, CmsNavLink, CmsSocialLink } from '@/lib/cms/types'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res)
      if (!admin) return
      const settings = await getOrCreateSiteSettings()
      return res.status(200).json({ settings: toSiteSettingsPublic(settings) })
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      res.setHeader('Cache-Control', 'no-store, must-revalidate')

      const patch: {
        navLinks?: CmsNavLink[]
        footerLinks?: CmsFooterLink[]
        socialLinks?: CmsSocialLink[]
        communitySignup?: CmsCommunitySignup
      } = {}

      if (Array.isArray(req.body?.navLinks)) patch.navLinks = req.body.navLinks
      if (Array.isArray(req.body?.footerLinks)) patch.footerLinks = req.body.footerLinks
      if (Array.isArray(req.body?.socialLinks)) patch.socialLinks = req.body.socialLinks
      if (req.body?.communitySignup && typeof req.body.communitySignup === 'object') {
        patch.communitySignup = req.body.communitySignup as CmsCommunitySignup
      }

      const settings = await saveSiteSettings(patch)
      return res.status(200).json({ settings })
    }

    return methodNotAllowed(res, ['GET', 'PUT', 'PATCH'])
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process settings'
    return res.status(500).json({ error: message })
  }
}
