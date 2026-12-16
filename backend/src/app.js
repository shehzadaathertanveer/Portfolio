import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import routes from './routes/index.js'

const app = express()

app.use(cors({ origin: env.clientUrl, credentials: true }))
app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true }))

app.use('/api', routes)

app.use(notFound)
app.use(errorHandler)

export default app
