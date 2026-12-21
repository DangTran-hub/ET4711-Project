const API_BASE = '/api/v1'

export async function post(path, body) {
  const { auth } = await import('./firebase')
  const user = auth.currentUser
  if (!user) throw Object.assign(new Error(), { code: 'UNAUTHENTICATED' })

  async function send(refresh) {
    const token = await user.getIdToken(refresh)
    return fetch(API_BASE + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  let response = await send(false)
  if (response.status === 401) response = await send(true)
  const data = await response.json()
  if (!response.ok) {
    throw Object.assign(new Error(), { status: response.status, code: data.error?.code })
  }
  return data
}
