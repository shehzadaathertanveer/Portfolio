import app from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { env } from './config/env.js'
import { loadRuntimeMailConfig } from './services/email.service.js'

const start = async () => {
  try {
    await connectDB()
    await loadRuntimeMailConfig()
    const server = app.listen(env.port, () => {
      console.log(`Server running on port ${env.port} [${env.nodeEnv}]`)
    })

    let shuttingDown = false
    const shutdown = (signal) => {
      if (shuttingDown) return
      shuttingDown = true
      console.log(`\n${signal} received. Shutting down gracefully...`)

      const forceExit = setTimeout(() => {
        console.error('Forced shutdown after timeout.')
        process.exit(1)
      }, 10000)
      forceExit.unref()

      server.close(async (error) => {
        try {
          await disconnectDB()
        } catch (dbError) {
          console.error('Error while closing MongoDB connection:', dbError.message)
        } finally {
          clearTimeout(forceExit)
          process.exit(error ? 1 : 0)
        }
      })
      // Stop keep-alive sockets from delaying a deploy restart.
      if (typeof server.closeIdleConnections === 'function') {
        server.closeIdleConnections()
      }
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
