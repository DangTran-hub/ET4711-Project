const { readFileSync } = require('node:fs');
const { after, before, test } = require('node:test');
const { assertFails, assertSucceeds, initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { collection, deleteDoc, doc, getDoc, getDocs, writeBatch, limit, orderBy, query, setDoc, serverTimestamp, Timestamp, where } = require('firebase/firestore');
const { deleteObject, getMetadata, ref, uploadBytes } = require('firebase/storage');

const projectId = 'demo-et4711';
const bucket = `gs://${projectId}.appspot.com`;
const reportId = 'fdabf5fc-a8b4-4e94-87f1-733ca2c42985';
const photoName = 'before_2ba78216-3a88-4683-af70-935e03bb0d96.jpg';
const photoMaxBytes = 8_388_608;
const bytes = new Uint8Array([255, 216, 255, 217]);
let env;

function actor(uid, role = 'TECHNICIAN') {
  return env.authenticatedContext(uid, { role });
}

function file(context, ticket, name = photoName, attempt = reportId) {
  return ref(context.storage(bucket), `reports/${ticket}/${attempt}/${name}`);
}

function writePhoto(context, ticket, name = photoName, contentType = 'image/jpeg', data = bytes, attempt = reportId) {
  return uploadBytes(file(context, ticket, name, attempt), data, { contentType });
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
  await env.clearFirestore();
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const profiles = [
      ['a', { role: 'DISPATCHER', isActive: true }],
      ['b', { role: 'TECHNICIAN', isActive: true }],
      ['d', { role: 'DISPATCHER', isActive: true }],
      ['inactive', { role: 'TECHNICIAN', isActive: false }],
    ];
    const tickets = [
      ['ticket-a', { assignedTo: 'a', status: 'IN_PROGRESS' }],
      ['ticket-b', { assignedTo: 'b', status: 'IN_PROGRESS' }],
      ['rejected', { assignedTo: 'a', status: 'REJECTED' }],
      ...['ASSIGNED', 'PENDING_REVIEW', 'APPROVED'].map((status) => [status, { assignedTo: 'a', status }]),
    ];
    await Promise.all([
      ...profiles.map(([id, data]) => setDoc(doc(db, 'users', id), data)),
      ...tickets.map(([id, data]) => setDoc(doc(db, 'tickets', id), data)),
      setDoc(doc(db, 'tickets/ticket-a/events/event-a'), { type: 'CHECKED_IN' }),
      setDoc(doc(db, 'tickets/ticket-b/events/event-b'), { type: 'CHECKED_IN' }),
      setDoc(doc(db, 'reports/report-a'), { technicianUid: 'a' }),
      setDoc(doc(db, 'reports/report-b'), { technicianUid: 'b' }),
      setDoc(doc(db, 'technicianLocations/b'), { isOnDuty: true }),
      writePhoto(context, 'ticket-b'),
    ]);
  });
});

after(async () => { await env?.cleanup(); });

test('private conversations are isolated by both UIDs and legacy ticket messages are read-only', async () => {
  const dispatch = actor('d', 'DISPATCHER').firestore();
  const tech = actor('b').firestore();
  const inbox = 'users/b/conversations';
  const thread = inbox + '/d';
  const path = thread + '/messages';
  const message = { senderUid: 'd', senderRole: 'DISPATCHER', text: 'Đã nhận', createdAt: serverTimestamp(), schemaVersion: 1 };
  const sent = doc(dispatch, path, 'sent');
  const marker = { schemaVersion: 1 };
  await assertFails(setDoc(doc(tech, thread), marker));
  await assertFails(setDoc(sent, message));
  const batch = writeBatch(dispatch);
  batch.set(doc(dispatch, thread), marker);
  batch.set(sent, message);
  await assertSucceeds(batch.commit());
  await assertSucceeds(setDoc(doc(dispatch, thread), marker));
  await assertFails(setDoc(doc(dispatch, thread), { ...marker, extra: true }));
  await assertSucceeds(getDocs(collection(tech, inbox)));
  await assertFails(getDocs(collection(dispatch, inbox)));
  await assertFails(setDoc(doc(dispatch, 'users/inactive/conversations/d'), marker));
  await assertFails(setDoc(doc(dispatch, 'users/a/conversations/d'), marker));
  await assertFails(setDoc(doc(dispatch, 'tickets/ticket-b/messages/new'), message));
  await assertSucceeds(getDocs(collection(tech, 'tickets/ticket-b/messages')));
  const other = actor('a', 'DISPATCHER').firestore();
  await assertFails(getDoc(doc(other, thread)));
  await assertFails(getDocs(collection(other, path)));
  await assertFails(setDoc(doc(other, path, 'spy'), { ...message, senderUid: 'a' }));
  await assertSucceeds(setDoc(doc(other, inbox + '/a'), marker));
  await assertSucceeds(getDocs(collection(other, inbox + '/a/messages')));
  const history = await assertSucceeds(getDocs(query(collection(tech, path), orderBy('createdAt', 'desc'), limit(50))));
  require('node:assert/strict').equal(history.docs[0].data().text, message.text);
  await assertSucceeds(setDoc(doc(tech, path, 'reply'), { ...message, senderRole: 'TECHNICIAN', senderUid: 'b' }));
  await assertSucceeds(getDoc(doc(dispatch, path, 'reply')));
  for (const context of [actor('a'), actor('inactive', 'DISPATCHER'), env.unauthenticatedContext()]) {
    const db = context.firestore();
    await assertFails(getDocs(collection(db, path)));
    await assertFails(setDoc(doc(collection(db, path)), message));
  }
  await assertFails(setDoc(sent, message));
  await assertFails(deleteDoc(sent));
  for (const patch of [{ senderUid: 'b' }, { senderRole: 'TECHNICIAN' }, { text: ' ' }, { text: 'x'.repeat(1001) },
    { createdAt: Timestamp.fromMillis(0) }, { extra: true }, { schemaVersion: 2 }]) {
    await assertFails(setDoc(doc(collection(dispatch, path)), { ...message, ...patch }));
  }
  await assertSucceeds(getDocs(collection(dispatch, 'tickets/APPROVED/messages')));
  await assertFails(setDoc(doc(dispatch, 'tickets/APPROVED/messages/m'), message));
  await assertFails(setDoc(doc(dispatch, 'tickets/missing/messages/m'), message));
});

test('unauthenticated, inactive, missing-profile and unknown-role users cannot access data', async () => {
  const contexts = [env.unauthenticatedContext(), actor('inactive'), actor('missing'), actor('a', 'UNKNOWN')];
  for (const context of contexts) {
    await assertFails(getDoc(doc(context.firestore(), 'tickets/ticket-b')));
    await assertFails(getMetadata(file(context, 'ticket-b')));
    await assertFails(writePhoto(context, 'ticket-a'));
  }
});

test('technician can read assigned records but cannot read another technician’s data', async () => {
  const tech = actor('a');
  const db = tech.firestore();
  for (const path of ['users/a', 'tickets/ticket-a', 'tickets/ticket-a/events/event-a', 'reports/report-a']) {
    await assertSucceeds(getDoc(doc(db, path)));
  }
  for (const path of ['users/b', 'tickets/ticket-b', 'tickets/ticket-b/events/event-b', 'reports/report-b', 'technicianLocations/b']) {
    await assertFails(getDoc(doc(db, path)));
  }
  await assertFails(getMetadata(file(tech, 'ticket-b')));
  await assertSucceeds(getDocs(query(collection(db, 'tickets'), where('assignedTo', '==', 'a'))));
  await assertSucceeds(getDocs(query(collection(db, 'reports'), where('technicianUid', '==', 'a'))));
  await assertFails(getDocs(collection(db, 'tickets')));
  await assertFails(getDocs(collection(db, 'reports')));
});

test('dispatcher can read permitted collections across technicians and cannot access device tokens', async () => {
  const dispatcher = actor('d', 'DISPATCHER');
  const db = dispatcher.firestore();
  for (const path of ['users', 'tickets', 'reports', 'technicianLocations', 'tickets/ticket-b/events']) {
    await assertSucceeds(getDocs(collection(db, path)));
  }
  await assertSucceeds(getMetadata(file(dispatcher, 'ticket-b')));
  await assertFails(getDoc(doc(db, 'deviceTokens/d')));
});

test('both roles are denied protected Firestore writes', async () => {
  for (const context of [actor('a'), actor('d', 'DISPATCHER')]) {
    for (const path of ['users/a', 'tickets/ticket-a', 'tickets/ticket-a/events/event-a', 'reports/report-a', 'deviceTokens/a']) {
      await assertFails(setDoc(doc(context.firestore(), path), { status: 'APPROVED' }));
    }
  }
});

test('only a technician can create or update their own correctly shaped location', async () => {
  const db = actor('a').firestore();
  const own = doc(db, 'technicianLocations/a');
  const valid = {
    isOnDuty: true, location: { lat: 21, lng: 105 }, accuracy: 5, heading: 0,
    updatedAt: serverTimestamp(), schemaVersion: 1,
  };
  await assertSucceeds(setDoc(own, valid));
  await assertSucceeds(setDoc(own, { ...valid, isOnDuty: false, location: null }));
  await assertSucceeds(getDoc(own));
  await assertFails(setDoc(doc(db, 'technicianLocations/b'), valid));
  await assertFails(setDoc(doc(actor('d', 'DISPATCHER').firestore(), 'technicianLocations/d'), valid));
  await assertFails(setDoc(own, { ...valid, unknown: 'field' }));
  await assertFails(setDoc(own, { ...valid, location: { lat: 'invalid', lng: 105 } }));
  await assertFails(setDoc(own, { ...valid, updatedAt: Timestamp.fromMillis(1) }));
  await assertFails(setDoc(own, { isOnDuty: false, updatedAt: serverTimestamp() }));
  await assertFails(deleteDoc(own));
});

test('Storage allows assigned technician uploads in eligible states and denies invalid uploads', async () => {
  const tech = actor('a');
  const dispatcher = actor('d', 'DISPATCHER');
  await assertSucceeds(writePhoto(tech, 'ticket-a'));
  await assertSucceeds(getMetadata(file(tech, 'ticket-a')));
  await assertSucceeds(writePhoto(tech, 'rejected', 'signature.png', 'image/png'));
  await assertFails(writePhoto(tech, 'ticket-b', 'signature.png', 'image/png'));
  for (const status of ['ASSIGNED', 'PENDING_REVIEW', 'APPROVED']) {
    await assertFails(writePhoto(tech, status));
  }
  await assertFails(writePhoto(dispatcher, 'ticket-a', 'signature.png', 'image/png'));
  await assertFails(writePhoto(tech, 'ticket-a', 'before_invalid.jpg'));
  await assertFails(writePhoto(tech, 'rejected', photoName, 'image/png'));
  await assertFails(writePhoto(tech, 'ticket-a', 'signature.png', 'image/jpeg'));
  await assertFails(writePhoto(tech, 'rejected', photoName, 'image/jpeg', bytes, 'invalid-report-id'));
  await assertFails(writePhoto(tech, 'rejected', photoName, 'image/jpeg', new Uint8Array(photoMaxBytes + 1)));
  await assertFails(writePhoto(tech, 'ticket-a'));
  await assertFails(deleteObject(file(tech, 'ticket-a')));
});
