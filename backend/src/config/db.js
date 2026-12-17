import dns from 'node:dns'
import mongoose from 'mongoose'
import { env } from './env.js'

// On some Windows/corporate networks Node's c-ares resolver refuses the SRV
// lookup used by `mongodb+srv://` URIs while the system resolver works. Probe
// the SRV record once and fall back to public resolvers if the local one fails.
const ensureSrvResolution = async (uri) => {
  if (!uri.startsWith('mongodb+srv://')) return
  try {
    const hostname = new URL(uri).hostname
    await dns.promises.resolveSrv(`_mongodb._tcp.${hostname}`)
  } catch {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1'])
    } catch {
      // Ignore — let mongoose report the original connection error.
    }
  }
}

export const connectDB = async () => {
  await ensureSrvResolution(env.mongoUri)
  const connection = await mongoose.connect(env.mongoUri)
  console.log(`MongoDB connected: ${connection.connection.host}`)
  return connection
}

export const disconnectDB = async () => {
  await mongoose.disconnect()
}
