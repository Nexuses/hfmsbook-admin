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
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD || ''
const rawDb = (process.env.ADMIN_DB_NAME || 'hfms_admin').trim()
const dbName = rawDb.endsWith('_uat') ? rawDb : `${rawDb}_uat` // UAT branch: never the production DB

if (!mongoUrl) {
  console.error('Missing MONGODB_URL in .env.local')
  process.exit(1)
}

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local before seeding.')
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
  const collection = db.collection('admin_users')
  const existing = await collection.findOne({ email })

  if (existing) {
    console.log(`Admin already exists: ${email}`)
  } else {
    const { hash, salt } = hashPassword(password)
    const now = new Date()
    await collection.insertOne({
      email,
      passwordHash: hash,
      passwordSalt: salt,
      name: 'Admin',
      createdAt: now,
      updatedAt: now,
    })
    console.log(`Created admin user: ${email}`)
  }

  await collection.createIndex({ email: 1 }, { unique: true })
  console.log(`Database: ${dbName}`)
} catch (error) {
  console.error('Failed to seed admin user:', error)
  process.exitCode = 1
} finally {
  await client.close()
}
