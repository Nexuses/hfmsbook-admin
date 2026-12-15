import { MongoClient, type Db } from 'mongodb'

const uri = process.env.MONGODB_URI

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined
}

function getClientPromise(): Promise<MongoClient> {
  if (!uri) {
    throw new Error('Missing MONGODB_URI environment variable')
  }

  // Reuse one client per server instance in every environment. Creating a new
  // client per request leaks connection pools and exhausts the Atlas connection limit.
  if (!global._mongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 3,
      minPoolSize: 0,
      maxIdleTimeMS: 10000,
      // Fail fast when Atlas/VPN is unreachable so pages don't hang ~30s per request.
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 3000,
    })
    global._mongoClientPromise = client.connect().catch((error) => {
      global._mongoClientPromise = undefined
      throw error
    })
  }
  return global._mongoClientPromise
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise()
  return client.db(process.env.MONGODB_DB_NAME || 'humans-first')
}

export const WALL_COLLECTION = 'wall_submissions'
export const JOIN_SUBMISSIONS_COLLECTION = 'join_submissions'
export const CONTACT_SUBMISSIONS_COLLECTION = 'contact_submissions'
export const AUDIOBOOK_ASK_COLLECTION = 'audiobook_ask_submissions'
export const AUDIOBOOK_JOIN_COLLECTION = 'audiobook_join_submissions'
