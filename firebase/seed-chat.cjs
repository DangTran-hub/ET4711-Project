// Local fixtures only. Never initialize the Admin SDK or use cloud credentials.
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing')
const { doc, setDoc } = require('firebase/firestore')

const projectId = 'demo-et4711'
const names = ['Nguyễn Đức Huy', 'Trần Văn Minh', 'Lê Hải Nam', 'Phạm Tuấn Anh']
const states = ['IN_PROGRESS', 'ASSIGNED', 'APPROVED', 'REJECTED']
const now = Date.now()
const ago = minutes => new Date(now - minutes * 60000)

async function account(id, role) {
  const url = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/' + projectId + '/accounts'
  const send = (suffix, data) => fetch(url + suffix, {
    method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const email = id + '@demo.test'
  const lookup = await send(':lookup', { email: [email] })
  if (!lookup.ok) throw Error(await lookup.text())
  if (!(await lookup.json()).users?.length) {
    const result = await send('', { localId: id, email, password: 'demo1234', customAttributes: JSON.stringify({ role }) })
    if (!result.ok) throw Error(await result.text())
  }
  const update = await send(':update', { localId: id, customAttributes: JSON.stringify({ role }) })
  if (!update.ok) throw Error(await update.text())
  return email
}

async function seed(context) {
  const db = context.firestore()
  const put = (path, data) => setDoc(doc(db, path), { ...data, schemaVersion: 1 })
  async function profile(id, displayName, role) {
    const email = await account(id, role)
    await put('users/' + id, { role, displayName, email, isActive: true, createdAt: ago(60) })
  }
  await profile('dispatcher', 'Trạm điều phối', 'DISPATCHER')
  for (const [i, name] of names.entries()) {
    const assignedTo = 'tech' + i
    await profile(assignedTo, name, 'TECHNICIAN')
    await put('tickets/' + (108 + i), {
      assignedTo, status: states[i], deviceName: ['Tủ nguồn rectifier #2', 'Module nguồn', 'Nguồn DC', 'Bộ lưu điện'][i],
      siteName: 'Trạm BTS Cầu Giấy 0' + (3 + i), location: { lat: 21.031, lng: 105.79 },
      description: 'Kiểm tra cảnh báo nguồn', createdBy: 'dispatcher', createdAt: ago(30 + i),
      assignedAt: ago(28 + i), updatedAt: ago(2 + i), slaMinutes: 120, slaDeadline: ago(-90 + i),
      checkinAt: i === 1 ? null : ago(22), checkinDistanceM: i === 1 ? null : 42,
      checkinReceivedAt: i === 1 ? null : ago(22), currentReportId: null, reportAttemptCount: 0, escalatedAt: null,
    })
  }
  await profile('tech4', 'Hoàng Minh An', 'TECHNICIAN')
  const thread = 'users/tech0/conversations/dispatcher'
  await put(thread, {})
  const messages = [
    'Đã nhận phiếu SC-108, em đang di chuyển đến trạm Cầu Giấy 03.',
    'Tủ nguồn rectifier #2 bị báo động ALM, mô đun 48V bị ngắt nguồn hoàn toàn.',
    'Em đang tiến hành tháo thay thế.',
    'Ok Huy, kiểm tra kỹ dây nguồn AC đầu vào và siết lại đầu cos nhé. Có cần thêm vật tư gì không?',
    'Dạ không cần, em có sẵn module dự phòng trong xe rồi.',
    'Đã thay xong, đèn ALM đã tắt, điện áp ổn định 53.8V.',
    'Em đang kiểm tra lại lần cuối.',
    'Đã nhận, anh chờ báo cáo trên hệ thống.',
  ]
  for (const [i, text] of messages.entries()) {
    const outgoing = i === 3 || i === 7
    await put(thread + '/messages/demo' + i, { text, createdAt: ago(26 - 3 * i),
      senderUid: outgoing ? 'dispatcher' : 'tech0', senderRole: outgoing ? 'DISPATCHER' : 'TECHNICIAN' })
  }
}

async function main() {
  const env = await initializeTestEnvironment({ projectId, firestore: { host: '127.0.0.1', port: 8080 } })
  try { await env.withSecurityRulesDisabled(seed) } finally { await env.cleanup() }
  console.log('Local dispatcher login: dispatcher@demo.test / demo1234')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
