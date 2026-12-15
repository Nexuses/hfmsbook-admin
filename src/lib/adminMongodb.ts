import dns from 'dns'
import { MongoClient, type Db, type MongoClientOptions } from 'mongodb'

// Prefer IPv4 first — Node 17+ can prefer IPv6 and break Atlas TLS on Windows.
dns.setDefaultResultOrder('ipv4first')

declare global {
  // eslint-disable-next-line no-var
  var _adminMongoClientPromise: Promise<MongoClient> | undefined
}

function getAdminMongoUri() {
  const uri = process.env.MONGODB_URL?.trim()
  if (!uri) {
    throw new Error('Missing MONGODB_URL environment variable')
  }

  // Atlas SRV URIs are more reliable with explicit write concern params.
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
    // Keep short in local/dev so a dead Mongo host cannot block every page for 20s+.
    serverSelectionTimeoutMS: 3000,
    connectTimeoutMS: 3000,
    socketTimeoutMS: 10000,
    maxPoolSize: 3,
    minPoolSize: 0,
    maxIdleTimeMS: 10000,
    // Force IPv4 — Windows + Atlas often fails TLS over IPv6 with
    // "tlsv1 alert internal error" (OpenSSL alert 80).
    family: 4,
    tls: true,
    retryWrites: true,
  }
}

function connectAdminClient() {
  const client = new MongoClient(getAdminMongoUri(), getClientOptions())
  return client.connect().catch((error) => {
    // Clear cached promise so the next request can retry a fresh handshake.
    global._adminMongoClientPromise = undefined
    throw error
  })
}

function getAdminClientPromise(): Promise<MongoClient> {
  // Reuse one client per server instance in every environment. Creating a new
  // client per request leaks connection pools and exhausts the Atlas connection limit.
  if (!global._adminMongoClientPromise) {
    global._adminMongoClientPromise = connectAdminClient()
  }
  return global._adminMongoClientPromise
}

export async function getAdminDb(): Promise<Db> {
  const client = await getAdminClientPromise()
  return client.db(process.env.ADMIN_DB_NAME || 'hfms_admin')
}

export const ADMIN_USERS_COLLECTION = 'admin_users'
