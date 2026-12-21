import useLocationMap from '../hooks/useLocationMap'

export default function LocationMap({ location, onPick, radius }) {
  const { container, status } = useLocationMap(location, onPick, radius)
  return (
    <section className="location-map" aria-label={onPick ? 'Chọn vị trí trên bản đồ' : 'Vị trí sự cố'}>
      <div ref={container} />
      {status !== 'READY' && (
        <span role="status">{status === 'ERROR' ? 'Không tải được bản đồ' : 'Đang tải bản đồ…'}</span>
      )}
    </section>
  )
}
