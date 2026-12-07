import { MongoClient, type Db } from 'mongodb'
import { uatDbName } from './uatDbName'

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
    const client = new MongoClient(uri, { maxPoolSize: 3, minPoolSize: 0, maxIdleTimeMS: 10000 })
    global._mongoClientPromise = client.connect().catch((error) => {
      global._mongoClientPromise = undefined
      throw error
    })
  }
  return global._mongoClientPromise
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise()
  return client.db(uatDbName(process.env.MONGODB_DB_NAME || 'humans-first'))
}

export const WALL_COLLECTION = 'wall_submissions'
export const JOIN_SUBMISSIONS_COLLECTION = 'join_submissions'
export const CONTACT_SUBMISSIONS_COLLECTION = 'contact_submissions'
