/**
 * Copies production data into the UAT databases (<name>_uat) for client testing.
 *
 *   node scripts/copy-prod-to-uat.mjs            # add missing docs, keep existing UAT docs
 *   node scripts/copy-prod-to-uat.mjs --replace  # wipe each UAT collection first, then copy
 *
 * Source (production) databases are only READ. Writes go only to "<name>_uat".
 * Reads MONGODB_URL/ADMIN_DB_NAME (CMS) and MONGODB_URI/MONGODB_DB_NAME (forms) from .env.local.
 */
import dns from 'dns'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { MongoClient } from 'mongodb'

dns.setDefaultResultOrder('ipv4first')

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), '.env.local')
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const eq = t.indexOf('=')
    if (eq === -1) continue
    const key = t.slice(0, eq).trim()
    const value = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnvLocal()
const replace = process.argv.includes('--replace')
const strip = (n) => n.trim().replace(/_uat$/, '')

const targets = [
  { label: 'CMS / admin', uri: process.env.MONGODB_URL, base: strip(process.env.ADMIN_DB_NAME || 'hfms_admin') },
  { label: 'Forms', uri: process.env.MONGODB_URI, base: strip(process.env.MONGODB_DB_NAME || 'humans-first') },
]

async function copyDb({ label, uri, base }) {
  if (!uri) return console.log(`[${label}] skipped: connection string not set`)
  const srcName = base
  const dstName = `${base}_uat`
  if (srcName === dstName) throw new Error('Source and target are identical, refusing to continue')

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000, connectTimeoutMS: 20000, family: 4, maxPoolSize: 2 })
  try {
    await client.connect()
    const src = client.db(srcName)
    const dst = client.db(dstName)
    console.log(`[${label}] ${srcName}  ->  ${dstName}${replace ? '  (replace mode)' : ''}`)

    const collections = (await src.listCollections({}, { nameOnly: true }).toArray())
      .map((c) => c.name)
      .filter((n) => !n.startsWith('system.'))

    for (const name of collections) {
      const docs = await src.collection(name).find({}).toArray()
      const target = dst.collection(name)
      if (replace) await target.deleteMany({})
      let inserted = 0
      if (docs.length) {
        try {
          const res = await target.insertMany(docs, { ordered: false })
          inserted = res.insertedCount
        } catch (error) {
          inserted = error?.result?.insertedCount ?? error?.insertedCount ?? 0 // duplicates already in UAT
        }
      }
      for (const idx of await src.collection(name).indexes()) {
        if (idx.name === '_id_') continue
        const { key, v, ns, ...opts } = idx
        try { await target.createIndex(key, opts) } catch { /* index already there */ }
      }
      console.log(`   ${name}: ${docs.length} in production, ${inserted} written to UAT`)
    }
  } finally {
    await client.close()
  }
}

for (const t of targets) {
  try { await copyDb(t) } catch (e) { console.error(`[${t.label}] failed:`, e.message); process.exitCode = 1 }
}
