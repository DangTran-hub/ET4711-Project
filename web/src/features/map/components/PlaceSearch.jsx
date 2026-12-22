import usePlaceSearch from '../hooks/usePlaceSearch'
import '../placeSearch.css'

const messages = {
  LOADING: 'Đang tìm địa điểm…',
  EMPTY: 'Không tìm thấy. Thử thêm tên đường hoặc thành phố.',
  ERROR: 'Không thể tìm kiếm. Thử lại hoặc chọn trên bản đồ.',
}

export default function PlaceSearch({ onSelect }) {
  const { query, changeQuery, results, status, active, select, onKeyDown } = usePlaceSearch(onSelect)
  return (
    <div className="place-search">
      <div className="place-input">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        <input role="combobox" aria-label="Tìm địa chỉ hoặc địa điểm" placeholder="Tìm địa chỉ hoặc địa điểm"
          autoComplete="off" aria-autocomplete="list" aria-expanded={!!results.length}
          aria-controls="place-options" aria-activedescendant={results.length ? 'place-' + active : undefined}
          value={query} onChange={event => changeQuery(event.target.value)} onKeyDown={onKeyDown} />
        {query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => changeQuery('')}>×</button>}
      </div>
      {messages[status] && <p role="status">{messages[status]}</p>}
      <ul id="place-options" role="listbox" aria-label="Kết quả tìm kiếm" hidden={!results.length}>
        {results.map((place, index) => (
          <li key={index} id={'place-' + index} role="option" aria-selected={active === index}
            ref={node => { if (node && active === index) node.scrollIntoView({ block: 'nearest' }) }}
            onClick={() => select(place)}>
            {place.title}
            <small>{place.subtitle}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
