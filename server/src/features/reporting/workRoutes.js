const express = require('express')
const { requireRole } = require('../../middleware/dispatcher')
const { documentId } = require('../tickets/ticketValidation')
const { checkIn, submit } = require('./workService')
const { review, readEvidence } = require('./reviewService')

function workRoutes(firebase) {
  const router = express.Router()
  const technician = [requireRole(firebase.auth, 'TECHNICIAN'), express.json()]
  const dispatcher = [requireRole(firebase.auth, 'DISPATCHER'), express.json()]
  router.get('/reports/:reportId/evidence/:fileId', dispatcher, async (req, res) => {
    const { reportId, fileId } = req.params
    const { mime, bytes } = await readEvidence(firebase, req.actorUid, reportId, fileId)
    res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' })
      .type(mime).send(bytes)
  })
  router.post('/reports/:reportId/approve', dispatcher, async (req, res) => {
    res.json(await review(firebase, req.actorUid, req.params.reportId, 'APPROVED'))
  })
  router.post('/reports/:reportId/reject', dispatcher, async (req, res) => {
    res.json(await review(firebase, req.actorUid, req.params.reportId, 'REJECTED', req.body?.reason))
  })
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
