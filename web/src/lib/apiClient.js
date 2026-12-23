const API_BASE = '/api/v1'

export function post(path, body) {
  return request(path, { method: 'POST', body: JSON.stringify(body) })
}

export function getImage(path, signal) {
  return request(path, { method: 'GET', signal })
}

async function request(path, options) {
  const { auth } = await import('./firebase')
  const user = auth.currentUser
  if (!user) throw Object.assign(new Error(), { code: 'UNAUTHENTICATED' })

  async function send(refresh) {
    const token = await user.getIdToken(refresh)
    return fetch(API_BASE + path, {
      ...options,
      headers: { Authorization: 'Bearer ' + token,
        ...(options.method === 'POST' && { 'Content-Type': 'application/json' }) },
    })
  }

  let response = await send(false)
  if (response.status === 401) response = await send(true)
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw Object.assign(new Error(), { status: response.status, code: data?.error?.code })
  }
  return options.method === 'GET' ? response.blob() : response.json()
}
