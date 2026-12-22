import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const PICK_ZOOM = 16.5

export default function useLocationMap(location, onPick, radius) {
  const container = useRef(null)
  const layers = useRef(null)
  const [status, setStatus] = useState('LOADING')

  useEffect(() => {
    const map = L.map(container.current, { zoomSnap: 0.5, attributionControl: false, zoomControl: false })
    L.control.zoom({ position: onPick ? 'topleft' : 'topright' }).addTo(map)
    L.control.attribution({ prefix: false }).addTo(map)
    L.control.scale({ imperial: false, maxWidth: onPick ? 100 : 80 }).addTo(map)
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      tileSize: onPick ? 512 : 256,
      zoomOffset: onPick ? -1 : 0,
      maxZoom: onPick ? 20 : 19,
    }).addTo(map)
    let failed = false
    tiles.on('loading', () => { failed = false })
    tiles.on('tileerror', () => { failed = true })
    tiles.on('load', () => setStatus(failed ? 'ERROR' : 'READY'))

    const pin = L.divIcon({
      className: 'location-pin', iconSize: [24, 32], iconAnchor: [12, 32],
      html: '<svg viewBox="0 0 24 32"><path fill="#2161ea" d="M12 32C9 28 0 18 0 12a12 12 0 0 1 24 0c0 6-9 16-12 20Z"/><circle cx="12" cy="12" r="5" fill="white"/></svg>',
    })
    const marker = L.marker([0, 0], { icon: pin, draggable: Boolean(onPick), title: 'Vị trí sự cố' })
    if (!onPick) marker.bindTooltip(radius + ' m', { permanent: true, direction: 'bottom' })
    const circle = L.circle([0, 0], {
      radius, color: '#2563eb', weight: 1.5, opacity: 0.45, dashArray: '4 3',
      fillOpacity: 0.09, interactive: false,
    })
    layers.current = { map, marker, circle }
    function pick({ lat, lng }) {
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) onPick({ lat, lng })
    }
    if (onPick) {
      map.on('click', event => pick(event.latlng.wrap()))
      marker.on('dragend', () => pick(marker.getLatLng().wrap()))
    }
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(container.current)
    return () => {
      observer.disconnect()
      tiles.off('load')
      map.remove()
    }
  }, [onPick, radius])

  useEffect(() => {
    const { map, marker, circle } = layers.current
    map.setView(location, map.getZoom() ?? (onPick ? PICK_ZOOM : 16))
    circle.setLatLng(location).addTo(map)
    marker.setLatLng(location).addTo(map)
  }, [location, onPick, radius])

  function focusPlace(point) {
    const { map } = layers.current
    map.setView(point, Math.max(map.getZoom(), PICK_ZOOM), { animate: false })
  }

  return { container, status, focusPlace }
}
