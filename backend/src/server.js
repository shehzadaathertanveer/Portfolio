import app from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { env } from './config/env.js'

const start = async () => {
  try {
    await connectDB()
    const server = app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port} [${env.nodeEnv}]`)
    })

    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`)
      server.close(async () => {
        await disconnectDB()
        process.exit(0)
      })
    }

    process.on('SIGINT', () => shutdown('SIGINT'))
    process.on('SIGTERM', () => shutdown('SIGTERM'))
  } catch (error) {
    console.error('Failed to start server:', error.message)
    process.exit(1)
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason)
})

start()
