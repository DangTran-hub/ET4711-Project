const express = require('express')
const { requireDispatcher } = require('../../middleware/dispatcher')
const { parseTicket, documentId } = require('./ticketValidation')
const { createTicket, assignTicket } = require('./ticketService')

function ticketRoutes(firebase) {
  const router = express.Router()
  router.use(requireDispatcher(firebase.auth), express.json())

  router.post('/', async (req, res) => {
    const result = await createTicket(firebase.db, req.actorUid, parseTicket(req.body))
    res.status(201).json(result)
  })

  router.post('/:ticketId/assign', async (req, res) => {
    const ticketId = documentId(req.params.ticketId)
    const technicianUid = documentId(req.body?.technicianUid, 128)
    res.json(await assignTicket(firebase, req.actorUid, ticketId, technicianUid))
  })

  return router
}

module.exports = { ticketRoutes }
