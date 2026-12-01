const express = require('express');
const cors = require('cors');
const { FieldValue } = require('firebase-admin/firestore');
const { authorize, respondError } = require('./authorization');
const { localFirebase } = require('./firebase');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Xin chào từ server' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.put('/api/v1/devices/token', authorize(localFirebase), async (req, res) => {
  const { fcmToken } = req.body ?? {};
  if (typeof fcmToken !== 'string' || !/^\S+$/.test(fcmToken)) {
    return respondError(res, 400, 'INVALID_BODY', 'A nonempty FCM token is required.');
  }

  await localFirebase().db.doc(`deviceTokens/${req.identity.uid}`).set({
    tokens: FieldValue.arrayUnion(fcmToken),
    updatedAt: FieldValue.serverTimestamp(),
    schemaVersion: 1,
  }, { merge: true });
  return res.sendStatus(204);
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return respondError(res, 400, 'INVALID_BODY', 'The JSON body is invalid.');
  }
  console.error('API request failed', error.code ?? error.name);
  return respondError(res, 500, 'INTERNAL', 'The server could not complete the request.');
});

if (require.main === module) {
  localFirebase();
  app.listen(3000, '127.0.0.1').on('listening', () => {
    console.log('Server chạy ở cổng 3000');
  });
}

module.exports = app;
