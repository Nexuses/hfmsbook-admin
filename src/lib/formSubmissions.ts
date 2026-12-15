/** Client-safe types and display helpers for admin form submissions (no MongoDB). */

export type FormSubmissionType = 'join' | 'contact' | 'audiobook-ask' | 'audiobook-join'

export type FormSubmissionRow = {
  id: string
  formType: FormSubmissionType
  name: string
  email: string
  phone: string
  city: string
  role: string
  question: string
  message: string
  wants: string[]
  publish: boolean | null
  updatesWhatsapp: boolean | null
  updatesEmail: boolean | null
  createdAt: string
}

export type FormSubmissionCounts = {
  total: number
  join: number
  contact: number
  audiobookAsk: number
  audiobookJoin: number
}

const FORM_LABELS: Record<FormSubmissionType, string> = {
  join: 'Event join',
  contact: 'Contact',
  'audiobook-ask': 'Audiobook ask',
  'audiobook-join': 'Audiobook community',
}

export function formTypeLabel(type: FormSubmissionType) {
  return FORM_LABELS[type]
}

export function formatSubmissionWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })
}

export function submissionSummary(row: FormSubmissionRow) {
  if (row.formType === 'audiobook-ask') return row.question || '—'
  if (row.formType === 'contact') return row.message || '—'
  if (row.formType === 'audiobook-join') {
    return row.wants.length ? row.wants.join(', ') : row.city || row.role || 'Community signup'
  }
  return row.city || 'Event join'
}
