const SEARCH_URL = 'https://photon.komoot.io/api/'

export async function searchPlaces(query, signal) {
  const params = new URLSearchParams({ q: query, limit: 5, lang: 'default' })
  const response = await fetch(SEARCH_URL + '?' + params, { signal, referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error('Location search failed')
  const { features } = await response.json()
  return features.flatMap(({ properties, geometry }) => {
    const [lng, lat] = geometry?.coordinates ?? []
    if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
        Math.abs(lat) > 90 || Math.abs(lng) > 180) return []

    const { name, housenumber, street, district, city, state, country } = properties
    const address = [housenumber, street].filter(Boolean).join(' ')
    const parts = [...new Set([name, address, district, city, state, country].filter(Boolean))]
    if (!parts.length) return []
    return [{ title: parts[0], subtitle: parts.slice(1).join(', '), location: { lat, lng } }]
  })
}
