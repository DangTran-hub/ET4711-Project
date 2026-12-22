const express = require('express')
const { requireRole } = require('../../middleware/dispatcher')
const { documentId } = require('../tickets/ticketValidation')
const { checkIn, submit } = require('./workService')

function workRoutes(firebase) {
  const router = express.Router()
  const technician = [requireRole(firebase.auth, 'TECHNICIAN'), express.json()]
  router.post('/tickets/:ticketId/check-in', technician, async (req, res) => {
    res.json(await checkIn(firebase.db, req.actorUid, documentId(req.params.ticketId), req.body || {}))
  })
  router.post('/reports', technician, async (req, res) => {
    documentId(req.body?.ticketId)
    const { created, result } = await submit(firebase, req.actorUid, req.body)
    res.status(created ? 201 : 200).json(result)
  })
  return router
}

module.exports = { workRoutes }
