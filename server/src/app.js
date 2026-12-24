const { requireRole } = require('./middleware/dispatcher')
const { registerDevice } = require('./features/devices/notifications')
const express = require('express')
const cors = require('cors')
const { ticketRoutes } = require('./features/tickets/ticketRoutes')
const { handleError } = require('./apiError')
const { accountRoutes } = require('./features/accounts/accountRoutes')
const { workRoutes } = require('./features/reporting/workRoutes')

function createApp(firebase) {
  const app = express()
  app.use(cors({ origin: process.env.WEB_ORIGIN || 'http://localhost:5173' }))
  app.get('/health', (req, res) => res.json({ status: 'OK' }))
  app.put('/api/v1/devices/token', requireRole(firebase.auth, 'TECHNICIAN', 'DISPATCHER'),
    express.json(), async (req, res) => {
      await registerDevice(firebase.db, req.actorUid, req.body?.fcmToken)
      res.sendStatus(204)
    })
  app.use('/api/v1', accountRoutes(firebase))
  app.use('/api/v1', workRoutes(firebase))
  app.use('/api/v1/tickets', ticketRoutes(firebase))
  app.use((req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found.' } }))
  app.use(handleError)
  return app
}

module.exports = { createApp }
