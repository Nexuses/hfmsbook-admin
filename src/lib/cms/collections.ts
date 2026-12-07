import { ObjectId, type WithId } from 'mongodb'
import { getAdminDb } from '@/lib/adminMongodb'
import type {
  CmsMedia,
  CmsMediaPublic,
  CmsPage,
  CmsPagePublic,
  CmsSiteSettings,
  CmsSiteSettingsPublic,
} from './types'

export const CMS_PAGES_COLLECTION = 'cms_pages'
export const CMS_MEDIA_COLLECTION = 'cms_media'
export const CMS_SETTINGS_COLLECTION = 'cms_settings'

export function toPagePublic(doc: WithId<CmsPage>): CmsPagePublic {
  // Omit undefined fields — Next.js GSSP cannot serialize `undefined`.
  const page: CmsPagePublic = {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    template: doc.template,
    status: doc.status,
    layout: doc.layout || [],
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }
  if (doc.seo) page.seo = doc.seo
  if (doc.eventMeta) page.eventMeta = doc.eventMeta
  return page
}

export function toMediaPublic(doc: WithId<CmsMedia>): CmsMediaPublic {
  const media: CmsMediaPublic = {
    id: doc._id.toString(),
    filename: doc.filename,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    filesize: doc.filesize,
    url: doc.url,
    kind: doc.kind,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }
  if (doc.alt !== undefined) media.alt = doc.alt
  if (doc.archived !== undefined) media.archived = doc.archived
  return media
}

export async function getCmsPagesCollection() {
  const db = await getAdminDb()
  return db.collection<CmsPage>(CMS_PAGES_COLLECTION)
}

export async function getCmsMediaCollection() {
  const db = await getAdminDb()
  return db.collection<CmsMedia>(CMS_MEDIA_COLLECTION)
}

export async function getCmsSettingsCollection() {
  const db = await getAdminDb()
  return db.collection<CmsSiteSettings>(CMS_SETTINGS_COLLECTION)
}

export function toSiteSettingsPublic(doc: CmsSiteSettings): CmsSiteSettingsPublic {
  return {
    navLinks: doc.navLinks || [],
    footerLinks: doc.footerLinks || [],
    socialLinks: doc.socialLinks || [],
    communitySignup: doc.communitySignup,
    updatedAt: doc.updatedAt.toISOString(),
  }
}

declare global {
  // eslint-disable-next-line no-var
  var _cmsIndexesPromise: Promise<void> | undefined
}

export function ensureCmsIndexes(): Promise<void> {
  // Index creation only needs to run once per server instance, not on every request.
  if (!global._cmsIndexesPromise) {
    global._cmsIndexesPromise = createCmsIndexes().catch((error) => {
      global._cmsIndexesPromise = undefined
      throw error
    })
  }
  return global._cmsIndexesPromise
}

async function createCmsIndexes() {
  const pages = await getCmsPagesCollection()
  const media = await getCmsMediaCollection()
  const settings = await getCmsSettingsCollection()
  await pages.createIndex({ slug: 1 }, { unique: true })
  await pages.createIndex({ status: 1, updatedAt: -1 })
  await pages.createIndex({ template: 1, 'eventMeta.featured': 1 })
  await media.createIndex({ createdAt: -1 })
  await media.createIndex({ archived: 1, kind: 1 })
  await settings.createIndex({ key: 1 }, { unique: true })
}

export async function findPageBySlug(slug: string) {
  const pages = await getCmsPagesCollection()
  return pages.findOne({ slug })
}

export async function findPageById(id: string) {
  if (!ObjectId.isValid(id)) return null
  const pages = await getCmsPagesCollection()
  return pages.findOne({ _id: new ObjectId(id) })
}

export async function listPages() {
  const pages = await getCmsPagesCollection()
  return pages.find({}).sort({ updatedAt: -1 }).toArray()
}

export async function listMedia(includeArchived = false) {
  const media = await getCmsMediaCollection()
  const filter = includeArchived ? {} : { archived: { $ne: true } }
  return media.find(filter).sort({ createdAt: -1 }).toArray()
}
