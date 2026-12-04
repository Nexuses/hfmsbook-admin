import {
  ensureCmsIndexes,
  getCmsSettingsCollection,
  toSiteSettingsPublic,
} from './collections'
import { buildDefaultSiteSettings, ensureNavDropdowns } from './siteSettingsDefaults'
import type {
  CmsFooterLink,
  CmsNavLink,
  CmsSiteSettings,
  CmsSiteSettingsPublic,
  CmsSocialLink,
} from './types'

export { buildDefaultSiteSettings } from './siteSettingsDefaults'

export async function getOrCreateSiteSettings(): Promise<CmsSiteSettings> {
  await ensureCmsIndexes()
  const collection = await getCmsSettingsCollection()
  const existing = await collection.findOne({ key: 'site' })
  if (existing) return existing

  const defaults = buildDefaultSiteSettings()
  const doc: CmsSiteSettings = { ...defaults, updatedAt: new Date() }
  await collection.insertOne(doc)
  return doc
}

export async function loadSiteSettings(): Promise<CmsSiteSettingsPublic> {
  try {
    if (!process.env.MONGODB_URL) {
      const defaults = buildDefaultSiteSettings()
      return {
        ...defaults,
        updatedAt: new Date(0).toISOString(),
      }
    }
    const settings = await getOrCreateSiteSettings()
    const publicSettings = toSiteSettingsPublic(settings)
    return {
      ...publicSettings,
      navLinks: ensureNavDropdowns(publicSettings.navLinks),
    }
  } catch {
    const defaults = buildDefaultSiteSettings()
    return {
      ...defaults,
      updatedAt: new Date(0).toISOString(),
    }
  }
}

export async function saveSiteSettings(
  patch: Partial<
    Pick<CmsSiteSettings, 'navLinks' | 'footerLinks' | 'socialLinks' | 'communitySignup'>
  >,
): Promise<CmsSiteSettingsPublic> {
  await ensureCmsIndexes()
  const collection = await getCmsSettingsCollection()
  const current = await getOrCreateSiteSettings()
  const next: CmsSiteSettings = {
    ...current,
    ...patch,
    key: 'site',
    updatedAt: new Date(),
  }
  await collection.updateOne(
    { key: 'site' },
    {
      $set: {
        navLinks: next.navLinks,
        footerLinks: next.footerLinks,
        socialLinks: next.socialLinks,
        communitySignup: next.communitySignup,
        updatedAt: next.updatedAt,
      },
    },
    { upsert: true },
  )
  return toSiteSettingsPublic(next)
}

export function enabledNavLinks(settings: CmsSiteSettingsPublic): CmsNavLink[] {
  return (settings.navLinks || []).filter((link) => link.enabled !== false)
}

export function enabledFooterLinks(settings: CmsSiteSettingsPublic): CmsFooterLink[] {
  return (settings.footerLinks || []).filter((link) => link.enabled !== false)
}

export function enabledSocialLinks(settings: CmsSiteSettingsPublic): CmsSocialLink[] {
  return (settings.socialLinks || []).filter((link) => link.enabled !== false)
}

export type { CmsCommunitySignup } from './types'
