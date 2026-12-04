import type { NextApiRequest, NextApiResponse } from 'next'
import formidable, { type File } from 'formidable'
import { readFile } from 'fs/promises'
import {
  ensureCmsIndexes,
  getCmsMediaCollection,
  listMedia,
  toMediaPublic,
} from '@/lib/cms/collections'
import { saveUploadedFile } from '@/lib/cms/mediaStorage'
import { methodNotAllowed, requireAdmin } from '@/lib/cms/requireAdmin'
import type { CmsMedia } from '@/lib/cms/types'

export const config = {
  api: {
    bodyParser: false,
  },
}

function parseMultipart(req: NextApiRequest) {
  const form = formidable({
    multiples: false,
    keepExtensions: true,
    maxFileSize: 100 * 1024 * 1024,
  })

  return new Promise<{ fields: Record<string, string>; file: File | null }>((resolve, reject) => {
    form.parse(req, (error, fields, files) => {
      if (error) {
        reject(error)
        return
      }

      const normalizedFields: Record<string, string> = {}
      for (const [key, value] of Object.entries(fields)) {
        const entry = Array.isArray(value) ? value[0] : value
        if (typeof entry === 'string') normalizedFields[key] = entry
      }

      const raw = files.file
      const file = Array.isArray(raw) ? raw[0] : raw
      resolve({ fields: normalizedFields, file: file || null })
    })
  })
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      await ensureCmsIndexes()
      const includeArchived = req.query.includeArchived === '1'
      const media = await listMedia(includeArchived)
      return res.status(200).json({ media: media.map(toMediaPublic) })
    }

    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res)
      if (!admin) return

      await ensureCmsIndexes()
      const { fields, file } = await parseMultipart(req)

      if (!file || !file.filepath) {
        return res.status(400).json({ error: 'File is required.' })
      }

      const buffer = await readFile(file.filepath)
      const originalName = file.originalFilename || 'upload'
      const mimeType = file.mimetype || 'application/octet-stream'
      const saved = await saveUploadedFile({ originalName, mimeType, buffer })

      const now = new Date()
      const doc: CmsMedia = {
        filename: saved.filename,
        originalName,
        mimeType,
        filesize: buffer.length,
        url: saved.url,
        kind: saved.kind,
        alt: fields.alt?.trim() || '',
        createdAt: now,
        updatedAt: now,
        archived: false,
      }

      const media = await getCmsMediaCollection()
      const result = await media.insertOne(doc)
      return res.status(201).json({ media: toMediaPublic({ ...doc, _id: result.insertedId }) })
    }

    return methodNotAllowed(res, ['GET', 'POST'])
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to process media request'
    return res.status(500).json({ error: message })
  }
}
