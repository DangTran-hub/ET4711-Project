const { createHash } = require('node:crypto')
const { Timestamp } = require('firebase-admin/firestore')
const { ApiError } = require('../../apiError')

// docs/01 configuration
const GEOFENCE_RADIUS_M = 100
const GPS_MAX_ACCURACY_M = 50
const CLOCK_SKEW_FLAG_MIN = 10
const PHOTO_MIN_PER_PHASE = 1
const PHOTO_MAX_PER_PHASE = 5
const PHOTO_MAX_BYTES = 8388608

function valid(condition) {
  if (!condition) throw new ApiError(400, 'INVALID_BODY', 'Invalid evidence.')
}

function uuid(value) {
  valid(typeof value === 'string' && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(value))
  return value
}

function timestamp(value) {
  valid(typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value.slice(0, 19)))
  return Timestamp.fromMillis(Date.parse(value))
}

function distance(a, b) {
  const radians = Math.PI / 180
  const h = Math.sin((a.lat - b.lat) * radians / 2) ** 2
    + Math.cos(a.lat * radians) * Math.cos(b.lat * radians)
    * Math.sin((a.lng - b.lng) * radians / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)))
}

function capture(input) {
  const { lat, lng } = input.location || {}
  const { accuracy, mockLocationDetected } = input
  valid(Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180
    && Number.isFinite(accuracy) && accuracy >= 0 && typeof mockLocationDetected === 'boolean')
  return { location: { lat, lng }, accuracy, mockLocationDetected, capturedAt: timestamp(input.capturedAt) }
}

function clockSkew(time, receipt, delayed) {
  const delta = receipt.toMillis() - time.toMillis()
  return delta < 0 || (!delayed && delta > CLOCK_SKEW_FLAG_MIN * 60000)
}

function flag(code) {
  return { code, severity: 'WARNING', detail: null }
}

function checkPosition(ticket, body, now) {
  const fix = capture(body)
  const distanceM = distance(fix.location, ticket.location)
  if (fix.accuracy > GPS_MAX_ACCURACY_M) throw new ApiError(422, 'GPS_ACCURACY_TOO_LOW', 'Poor GPS accuracy.')
  if (distanceM > GEOFENCE_RADIUS_M) throw new ApiError(422, 'OUT_OF_GEOFENCE', 'Outside site.', { distanceM })
  const flags = []
  if (fix.mockLocationDetected) flags.push(flag('MOCK_LOCATION'))
  if (clockSkew(fix.capturedAt, now, body.wasDelayedOffline)) flags.push(flag('CLOCK_SKEW'))
  return { checkinAt: fix.capturedAt, distanceM, flags }
}

function file(input, path) {
  valid(input.storagePath === path && typeof input.sha256 === 'string' && /^[a-f0-9]{64}$/.test(input.sha256))
  return { storagePath: path, sha256: input.sha256 }
}

function parseReport(body) {
  const { ticketId, clientReportId, photos, onsiteSignature, note = null, onsiteSignerName = null } = body
  const prefix = 'reports/' + ticketId + '/' + uuid(clientReportId) + '/'
  valid([note, onsiteSignerName].every(v => v === null || typeof v === 'string'))
  if (!Array.isArray(photos) || ['BEFORE', 'AFTER'].some(phase => {
    const count = photos.filter(p => p?.phase === phase).length
    return count < PHOTO_MIN_PER_PHASE || count > PHOTO_MAX_PER_PHASE
  })) throw new ApiError(422, 'REPORT_INCOMPLETE', 'Invalid before/after count.')
  valid(new Set(photos.map(p => p?.photoId)).size === photos.length)
  return {
    ticketId, note, onsiteSignerName, completedAt: timestamp(body.completedAt),
    onsiteSignature: onsiteSignature == null ? null : {
      ...file(onsiteSignature, prefix + 'signature.png'), signedAt: timestamp(onsiteSignature.signedAt),
    },
    photos: photos.map(p => {
      const { photoId, phase, heading, deviceId, source, sizeBytes } = p || {}
      valid(['BEFORE', 'AFTER'].includes(phase) && source === 'IN_APP_CAMERA'
        && (heading === null || (Number.isFinite(heading) && heading >= 0 && heading < 360))
        && Number.isInteger(sizeBytes) && sizeBytes > 0 && sizeBytes <= PHOTO_MAX_BYTES)
      return { photoId, phase, heading, deviceId: uuid(deviceId), source, sizeBytes, ...capture(p),
        ...file(p, prefix + phase.toLowerCase() + '_' + uuid(photoId) + '.jpg') }
    }),
  }
}

async function verifyFile(bucket, evidence, mime) {
  const object = bucket.file(evidence.storagePath)
  try {
    const [meta] = await object.getMetadata()
    const size = Number(meta.size)
    valid(meta.contentType === mime && size > 0 && size <= PHOTO_MAX_BYTES
      && (mime === 'image/png' || size === evidence.sizeBytes))
    const [bytes] = await object.download({ decompress: false })
    valid(bytes.length === size && bytes.subarray(0, mime === 'image/png' ? 8 : 3).toString('hex')
      === (mime === 'image/png' ? '89504e470d0a1a0a' : 'ffd8ff'))
    if (createHash('sha256').update(bytes).digest('hex') !== evidence.sha256) {
      throw new ApiError(422, 'PHOTO_HASH_MISMATCH', 'Evidence hash mismatch.')
    }
    return bytes
  } catch (error) {
    if (error.code === 404) throw new ApiError(422, 'PHOTO_NOT_FOUND', 'Evidence missing.')
    throw error
  }
}

async function verifyPhotos(bucket, photos) {
  // Bound simultaneous downloads and preserve the first failure in report order.
  const batchSize = 2
  for (let i = 0; i < photos.length; i += batchSize) {
    const results = await Promise.allSettled(photos.slice(i, i + batchSize).map(async photo => {
      await verifyFile(bucket, photo, 'image/jpeg')
    }))
    const failure = results.find(result => result.status === 'rejected')
    if (failure) throw failure.reason
  }
}

function reportFlags(report, ticket, start, delayed, initial, duplicate) {
  const codes = new Set(initial.map(f => f.code))
  const { receivedAt, completedAt, onsiteSignature } = report
  if (clockSkew(completedAt, receivedAt, delayed) || onsiteSignature?.signedAt.toMillis() > receivedAt.toMillis())
    codes.add('CLOCK_SKEW')
  if (duplicate) codes.add('DUPLICATE_HASH')
  for (const photo of report.photos) {
    if (photo.mockLocationDetected) codes.add('MOCK_LOCATION')
    if (photo.accuracy > GPS_MAX_ACCURACY_M) codes.add('LOW_GPS_ACCURACY')
    if (distance(ticket.location, photo.location) > GEOFENCE_RADIUS_M) codes.add('PHOTO_FAR_FROM_TICKET')
    const time = photo.capturedAt.toMillis()
    if (time > receivedAt.toMillis()) codes.add('CLOCK_SKEW')
    if (time < start.toMillis() || time > completedAt.toMillis()) codes.add('PHOTO_TIME_OUTSIDE_WINDOW')
  }
  return Array.from(codes, flag)
}

module.exports = { valid, uuid, checkPosition, parseReport, verifyFile, verifyPhotos, reportFlags }
