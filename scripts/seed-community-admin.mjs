import { randomBytes, scryptSync } from 'crypto'
import dns from 'dns'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { MongoClient } from 'mongodb'

dns.setDefaultResultOrder('ipv4first')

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

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(password, salt, 64).toString('hex')
  return { hash, salt }
}

loadEnvLocal()

const mongoUrl = process.env.MONGODB_URL
const email = (
  process.env.COMMUNITY_ADMIN_EMAIL ||
  process.env.ADMIN_EMAIL ||
  ''
)
  .trim()
  .toLowerCase()
const password = process.env.COMMUNITY_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || ''
const dbName = process.env.COMMUNITY_DB_NAME || 'hfms_community'

if (!mongoUrl) {
  console.error('Missing MONGODB_URL in .env.local')
  process.exit(1)
}

if (!email || !password) {
  console.error(
    'Set COMMUNITY_ADMIN_EMAIL/COMMUNITY_ADMIN_PASSWORD (or ADMIN_EMAIL/ADMIN_PASSWORD) in .env.local before seeding.',
  )
  process.exit(1)
}

const client = new MongoClient(mongoUrl, {
  serverSelectionTimeoutMS: 20000,
  connectTimeoutMS: 20000,
  family: 4,
  tls: true,
  retryWrites: true,
})

try {
  await client.connect()
  const db = client.db(dbName)
  const collection = db.collection('community_admins')
  const existing = await collection.findOne({ email })

  if (existing) {
    console.log(`Community admin already exists: ${email}`)
  } else {
    const { hash, salt } = hashPassword(password)
    const now = new Date()
    await collection.insertOne({
      email,
      passwordHash: hash,
      passwordSalt: salt,
      name: 'Community Admin',
      role: 'super_admin',
      active: true,
      createdAt: now,
      updatedAt: now,
    })
    console.log(`Created community admin: ${email}`)
  }

  await collection.createIndex({ email: 1 }, { unique: true })
  await db.collection('members').createIndex({ email: 1 }, { unique: true })
  await db.collection('otps').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  console.log(`Database: ${dbName}`)
} catch (error) {
  console.error('Failed to seed community admin:', error)
  process.exitCode = 1
} finally {
  await client.close()
}
