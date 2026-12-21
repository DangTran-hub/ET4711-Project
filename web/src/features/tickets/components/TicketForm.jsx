import { DEFAULT_SITE, SLA_MIN_MINUTES, SLA_MAX_MINUTES } from '../config'

function SlaControl({ value, onChange }) {
  return (
    <div className="ticket-row">
      <label htmlFor="sla">SLA xử lý</label>
      <div className="ticket-control sla">
        <button type="button" aria-label="Giảm SLA" disabled={value <= SLA_MIN_MINUTES}
          onClick={() => onChange(Math.max(SLA_MIN_MINUTES, Number(value) - 15))}>−</button>
        <input id="sla" type="number" required min={SLA_MIN_MINUTES} max={SLA_MAX_MINUTES}
          value={value} onChange={event => onChange(event.target.value)} />
        phút
        <button type="button" aria-label="Tăng SLA" disabled={value >= SLA_MAX_MINUTES}
          onClick={() => onChange(Math.min(SLA_MAX_MINUTES, Number(value) + 15))}>+</button>
      </div>
    </div>
  )
}

export default function TicketForm({ draft, onClose }) {
  const { location, setLocation, slaMinutes, setSlaMinutes, saving, error, submit } = draft
  return (
    <form className="ticket-form" onSubmit={submit}>
      <h2>Tạo phiếu sự cố mới</h2>
      <fieldset disabled={saving}>
        <label className="ticket-row dropdown">Trạm / Mã trạm
          <input className="ticket-control" name="siteName" list="sites" defaultValue={DEFAULT_SITE.siteName}
            onChange={event => {
              if (event.target.value === DEFAULT_SITE.siteName) setLocation(DEFAULT_SITE.location)
            }} />
          <datalist id="sites"><option value={DEFAULT_SITE.siteName} /></datalist>
        </label>
        <label className="ticket-row dropdown">Thiết bị
          <input className="ticket-control" name="deviceName" required list="devices" defaultValue="Tủ nguồn rectifier #2" />
          <datalist id="devices"><option value="Tủ nguồn rectifier #2" /></datalist>
        </label>
        <label className="ticket-row dropdown">Loại sự cố
          <select className="ticket-control" name="category">
            <option>Mất tín hiệu</option>
            <option>Mất nguồn</option>
            <option value="">Khác</option>
          </select>
        </label>
        <label className="ticket-description">Mô tả chi tiết<span>*</span>
          <textarea className="ticket-control" name="description" required
            placeholder="Tủ rectifier #2 báo lỗi, mất nguồn DC, đèn DC đỏ, trạm gián đoạn dịch vụ." />
        </label>
        <div className="ticket-row">Vị trí (GPS)
          <output className="ticket-control gps">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 22S4 15 4 10a8 8 0 0 1 16 0c0 5-8 12-8 12Z" />
              <circle cx="12" cy="10" r="2.6" />
            </svg>
            {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
          </output>
        </div>
        <SlaControl value={slaMinutes} onChange={setSlaMinutes} />
        {error && <div role="alert">{error}</div>}
      </fieldset>
      <footer>
        <button type="button" disabled={saving} onClick={onClose}>Hủy</button>
        <button className="primary" disabled={saving}>{saving ? 'Đang tạo…' : 'Tạo phiếu'}</button>
      </footer>
    </form>
  )
}
