const { FieldValue, Timestamp } = require('firebase-admin/firestore')

async function sendNotification({ db, messaging }, uid, data, notification) {
  const ref = db.collection('deviceTokens').doc(uid)
  const tokens = (await ref.get()).data()?.tokens ?? []
  let accepted = false
  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500)
    try {
      const { responses, successCount } = await messaging.sendEachForMulticast({
        tokens: batch, data, notification,
        android: { priority: 'high', notification: { channelId: 'tickets' } },
      })
      accepted ||= successCount > 0
      const expired = batch.filter((_, index) =>
        responses[index].error?.code === 'messaging/registration-token-not-registered')
      if (expired.length) {
        await ref.update({ tokens: FieldValue.arrayRemove(...expired), updatedAt: Timestamp.now() })
      }
    } catch {
      console.warn('FCM send or token cleanup failed')
    }
  }
  return accepted
}

module.exports = { sendNotification }
