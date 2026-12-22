import useLocationMap from '../hooks/useLocationMap'
import PlaceSearch from './PlaceSearch'

export default function LocationMap({ location, onPick, onPlaceSelect, radius }) {
  const { container, status, focusPlace } = useLocationMap(location, onPick, radius)

  function selectPlace(place) {
    focusPlace(place.location)
    onPlaceSelect(place)
  }

  return (
    <section className="location-map" aria-label={onPick ? 'Chọn vị trí trên bản đồ' : 'Vị trí sự cố'}>
      <div ref={container} />
      {onPlaceSelect && <PlaceSearch onSelect={selectPlace} />}
      {status !== 'READY' && (
        <span role="status">{status === 'ERROR' ? 'Không tải được bản đồ' : 'Đang tải bản đồ…'}</span>
      )}
    </section>
  )
}
