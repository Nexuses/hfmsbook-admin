import {
  AUDIOBOOK_ASK_COLLECTION,
  AUDIOBOOK_JOIN_COLLECTION,
  CONTACT_SUBMISSIONS_COLLECTION,
  getDb,
  JOIN_SUBMISSIONS_COLLECTION,
} from './mongodb'
import type { FormSubmissionCounts, FormSubmissionRow, FormSubmissionType } from './formSubmissions'

type StoredDoc = {
  _id: { toString(): string }
  formType?: string
  name?: string
  email?: string
  phone?: string
  city?: string
  role?: string
  question?: string
  message?: string
  wants?: string[]
  publish?: boolean
  updatesWhatsapp?: boolean
  updatesEmail?: boolean
  createdAt?: Date | string
}

function toIso(value: Date | string | undefined) {
  if (!value) return new Date(0).toISOString()
  if (value instanceof Date) return value.toISOString()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? new Date(0).toISOString() : parsed.toISOString()
}

function mapDoc(doc: StoredDoc, fallbackType: FormSubmissionType): FormSubmissionRow {
  const formType =
    doc.formType === 'join' ||
    doc.formType === 'contact' ||
    doc.formType === 'audiobook-ask' ||
    doc.formType === 'audiobook-join'
      ? doc.formType
      : fallbackType

  return {
    id: String(doc._id),
    formType,
    name: typeof doc.name === 'string' ? doc.name : '',
    email: typeof doc.email === 'string' ? doc.email : '',
    phone: typeof doc.phone === 'string' ? doc.phone : '',
    city: typeof doc.city === 'string' ? doc.city : '',
    role: typeof doc.role === 'string' ? doc.role : '',
    question: typeof doc.question === 'string' ? doc.question : '',
    message: typeof doc.message === 'string' ? doc.message : '',
    wants: Array.isArray(doc.wants) ? doc.wants.filter((item): item is string => typeof item === 'string') : [],
    publish: typeof doc.publish === 'boolean' ? doc.publish : null,
    updatesWhatsapp: typeof doc.updatesWhatsapp === 'boolean' ? doc.updatesWhatsapp : null,
    updatesEmail: typeof doc.updatesEmail === 'boolean' ? doc.updatesEmail : null,
    createdAt: toIso(doc.createdAt),
  }
}

async function listCollection(collection: string, fallbackType: FormSubmissionType, limit: number) {
  const db = await getDb()
  const docs = await db
    .collection<StoredDoc>(collection)
    .find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
  return docs.map((doc) => mapDoc(doc, fallbackType))
}

async function countCollection(collection: string) {
  const db = await getDb()
  return db.collection(collection).countDocuments()
}

export async function getFormSubmissionCounts(): Promise<FormSubmissionCounts> {
  if (!process.env.MONGODB_URI) {
    return { total: 0, join: 0, contact: 0, audiobookAsk: 0, audiobookJoin: 0 }
  }

  try {
    const [join, contact, audiobookAsk, audiobookJoin] = await Promise.all([
      countCollection(JOIN_SUBMISSIONS_COLLECTION),
      countCollection(CONTACT_SUBMISSIONS_COLLECTION),
      countCollection(AUDIOBOOK_ASK_COLLECTION),
      countCollection(AUDIOBOOK_JOIN_COLLECTION),
    ])
    return {
      join,
      contact,
      audiobookAsk,
      audiobookJoin,
      total: join + contact + audiobookAsk + audiobookJoin,
    }
  } catch (error) {
    console.error('Form submission counts error:', error)
    return { total: 0, join: 0, contact: 0, audiobookAsk: 0, audiobookJoin: 0 }
  }
}

export async function listFormSubmissions(options?: {
  type?: FormSubmissionType | 'all'
  limit?: number
}): Promise<FormSubmissionRow[]> {
  if (!process.env.MONGODB_URI) return []

  const type = options?.type || 'all'
  const limit = Math.min(Math.max(options?.limit ?? 200, 1), 500)

  try {
    const jobs: Promise<FormSubmissionRow[]>[] = []
    if (type === 'all' || type === 'join') {
      jobs.push(listCollection(JOIN_SUBMISSIONS_COLLECTION, 'join', limit))
    }
    if (type === 'all' || type === 'contact') {
      jobs.push(listCollection(CONTACT_SUBMISSIONS_COLLECTION, 'contact', limit))
    }
    if (type === 'all' || type === 'audiobook-ask') {
      jobs.push(listCollection(AUDIOBOOK_ASK_COLLECTION, 'audiobook-ask', limit))
    }
    if (type === 'all' || type === 'audiobook-join') {
      jobs.push(listCollection(AUDIOBOOK_JOIN_COLLECTION, 'audiobook-join', limit))
    }

    const batches = await Promise.all(jobs)
    return batches
      .flat()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
  } catch (error) {
    console.error('Form submission list error:', error)
    return []
  }
}
