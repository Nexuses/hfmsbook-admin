import { createHash, randomBytes } from 'crypto'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import type { CmsMediaKind } from './types'

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'cms')
const PUBLIC_PREFIX = '/uploads/cms'

export function detectMediaKind(mimeType: string): CmsMediaKind {
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  return 'file'
}

function sanitizeExtension(filename: string) {
  const ext = path.extname(filename || '').toLowerCase().replace(/[^.a-z0-9]/g, '')
  return ext || ''
}

export async function saveUploadedFile(file: {
  originalName: string
  mimeType: string
  buffer: Buffer
}) {
  await mkdir(UPLOAD_DIR, { recursive: true })

  const ext = sanitizeExtension(file.originalName)
  const stamp = Date.now().toString(36)
  const entropy = randomBytes(6).toString('hex')
  const hash = createHash('sha1').update(file.buffer).digest('hex').slice(0, 8)
  const filename = `${stamp}_${entropy}_${hash}${ext}`
  const absolutePath = path.join(UPLOAD_DIR, filename)

  // Always write a new file — never overwrite prior uploads.
  await writeFile(absolutePath, file.buffer)

  return {
    filename,
    url: `${PUBLIC_PREFIX}/${filename}`,
    kind: detectMediaKind(file.mimeType),
    absolutePath,
  }
}
