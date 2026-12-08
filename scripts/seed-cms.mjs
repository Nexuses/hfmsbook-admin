import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { createRequire } from 'module'

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), '.env.local')
  if (!existsSync(envPath)) return

  const raw = readFileSync(envPath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1).trim()
    if (!(key in process.env)) process.env[key] = value
  }
}

function uatName(name) {
  const n = name.trim()
  return n.endsWith('_uat') ? n : `${n}_uat` // UAT branch: never the production DB
}

loadEnvLocal()

if (!process.env.MONGODB_URL) {
  console.error('Missing MONGODB_URL in .env.local')
  process.exit(1)
}

const require = createRequire(import.meta.url)

async function main() {
  const { MongoClient } = require('mongodb')
  const client = new MongoClient(process.env.MONGODB_URL)
  await client.connect()
  const db = client.db(uatName(process.env.ADMIN_DB_NAME || 'hfms_admin'))
  const pages = db.collection('cms_pages')
  const media = db.collection('cms_media')

  await pages.createIndex({ slug: 1 }, { unique: true })
  await pages.createIndex({ status: 1, updatedAt: -1 })
  await media.createIndex({ createdAt: -1 })
  await media.createIndex({ archived: 1, kind: 1 })

  const existingHome = await pages.findOne({ slug: 'home' })
  const existingFaq = await pages.findOne({ slug: 'faq' })

  console.log('CMS indexes ready.')
  console.log(`home exists: ${Boolean(existingHome)}`)
  console.log(`faq exists: ${Boolean(existingFaq)}`)
  console.log('Next: sign in at /admin → Dashboard → "Seed homepage + FAQ" to import full block content.')
  await client.close()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
