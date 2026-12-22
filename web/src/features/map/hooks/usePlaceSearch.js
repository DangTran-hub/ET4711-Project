import { useEffect, useState } from 'react'
import { searchPlaces } from '../services/placeApi'

export default function usePlaceSearch(onSelect) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('IDLE')
  const [active, setActive] = useState(0)

  function changeQuery(value) {
    setQuery(value)
    setActive(0)
    setResults([])
    setStatus(value.trim().length >= 3 ? 'LOADING' : 'IDLE')
  }

  useEffect(() => {
    if (query.trim().length < 3) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const matches = await searchPlaces(query.trim(), controller.signal)
        if (controller.signal.aborted) return
        setResults(matches)
        setStatus(matches.length ? 'READY' : 'EMPTY')
      } catch {
        if (!controller.signal.aborted) setStatus('ERROR')
      }
    }, 400)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  function select(place) {
    changeQuery('')
    onSelect(place)
  }

  function onKeyDown(event) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') changeQuery('')
    if (!results.length) return
    if (event.key === 'Enter') select(results[active])
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((active + step + results.length) % results.length)
    }
  }

  return { query, changeQuery, results, status, active, select, onKeyDown }
}
