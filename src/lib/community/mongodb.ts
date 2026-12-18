import dns from 'dns'
import { MongoClient, type Db, type MongoClientOptions } from 'mongodb'

dns.setDefaultResultOrder('ipv4first')

declare global {
  var _communityMongoClientPromise: Promise<MongoClient> | undefined
}

function getCommunityMongoUri() {
  const uri = process.env.MONGODB_URL?.trim()
  if (!uri) {
    throw new Error('Missing MONGODB_URL environment variable')
  }

  if (uri.includes('mongodb+srv://') && !uri.includes('?')) {
    return `${uri.replace(/\/$/, '')}/?retryWrites=true&w=majority`
  }
  if (uri.includes('mongodb+srv://') && uri.endsWith('/')) {
    return `${uri.slice(0, -1)}/?retryWrites=true&w=majority`
  }
  return uri
}

function getClientOptions(): MongoClientOptions {
  return {
    serverSelectionTimeoutMS: 3000,
    connectTimeoutMS: 3000,
    socketTimeoutMS: 10000,
    maxPoolSize: 3,
    minPoolSize: 0,
    maxIdleTimeMS: 10000,
    family: 4,
    tls: true,
    retryWrites: true,
  }
}

function connectCommunityClient() {
  const client = new MongoClient(getCommunityMongoUri(), getClientOptions())
  return client.connect().catch((error) => {
    global._communityMongoClientPromise = undefined
    throw error
  })
}

function getCommunityClientPromise(): Promise<MongoClient> {
  if (!global._communityMongoClientPromise) {
    global._communityMongoClientPromise = connectCommunityClient()
  }
  return global._communityMongoClientPromise
}

export async function getCommunityDb(): Promise<Db> {
  const client = await getCommunityClientPromise()
  return client.db(process.env.COMMUNITY_DB_NAME || 'hfms_community')
}

export const COMMUNITY_ADMINS_COLLECTION = 'community_admins'
export const COMMUNITY_MEMBERS_COLLECTION = 'members'
export const COMMUNITY_OTPS_COLLECTION = 'otps'

let indexesReady: Promise<void> | null = null

/** Create indexes once per process. Safe to call from API handlers. */
export async function ensureCommunityIndexes() {
  if (!indexesReady) {
    indexesReady = (async () => {
      const db = await getCommunityDb()
      await Promise.all([
        db.collection(COMMUNITY_ADMINS_COLLECTION).createIndex({ email: 1 }, { unique: true }),
        db.collection(COMMUNITY_MEMBERS_COLLECTION).createIndex({ email: 1 }, { unique: true }),
        db.collection(COMMUNITY_MEMBERS_COLLECTION).createIndex({ accountStatus: 1, joinedAt: -1 }),
        db
          .collection(COMMUNITY_OTPS_COLLECTION)
          .createIndex({ destination: 1, purpose: 1, consumedAt: 1 }),
        db.collection(COMMUNITY_OTPS_COLLECTION).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      ])
    })().catch((error) => {
      indexesReady = null
      throw error
    })
  }
  await indexesReady
}
