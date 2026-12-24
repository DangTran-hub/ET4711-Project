import { formatDuration, formatTimeAgo } from '../../../utils/formatTimeAgo'
import { formatTicketCode } from '../../../utils/formatTicketCode'
import { useState } from 'react'
import useRoster from '../hooks/useRoster'
import { technicianView } from '../technicians'
import { LOCATION_STALE_AFTER_S, STATUS_LABELS } from '../config'

const FILTERS = { ALL: 'Tất cả', ONLINE: 'Trực tuyến', LOST: 'Mất tín hiệu', OFFLINE: 'Ngoại tuyến', FREE: 'Đang rảnh', BUSY: 'Đang làm việc' }
const LOST_LABEL = 'Mất tín hiệu (> ' + formatDuration(LOCATION_STALE_AFTER_S) + ')'

export default function TechnicianList({ openTicket, addTechnician }) {
  const { rows, now, error } = useRoster(null, true)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const view = rows && technicianView(rows, now, filter, search)

  return <div className="technicians">
    <div className="tech-heading">
      <div>
        <h1>Kỹ thuật viên</h1>
        Giám sát vị trí, trạng thái ca trực và phân công công việc thời gian thực
      </div>
      <button className="primary" onClick={addTechnician}>＋ Tạo tài khoản</button>
      {view && <small>⟳ &nbsp;Tự động cập nhật · {new Date(now).toLocaleTimeString('vi-VN')}</small>}
    </div>
    {error ? <p role="alert">Không tải được danh sách kỹ thuật viên.</p>
      : !view ? <p role="status">Đang tải kỹ thuật viên…</p>
      : <>
        <Summary counts={view.counts} />
        <div className="tech-tools">
          <label>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="10" cy="10" r="8" /><path d="m16 16 6 6" />
            </svg>
            <input type="search" aria-label="Tìm kỹ thuật viên" value={search}
              placeholder="Tìm kiếm kỹ thuật viên theo tên, mã, trạm…"
              onChange={event => setSearch(event.target.value)} />
          </label>
          <div role="group" aria-label="Lọc kỹ thuật viên">
            {Object.entries(FILTERS).map(([key, label]) =>
              <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {label} ({view.counts[key]})
              </button>)}
          </div>
        </div>
        {!view.visible.length ? <p role="status">{rows.length ? 'Không có kỹ thuật viên phù hợp.' : 'Chưa có kỹ thuật viên.'}</p>
          : <div className="tech-table">
            <table aria-label="Kỹ thuật viên">
              <thead><tr>
                <th>STT</th><th>Kỹ thuật viên</th><th>Vị trí (GPS)</th><th>Trạng thái</th>
                <th>Công việc hiện tại</th><th>Cập nhật cuối</th><th>Hành động</th>
              </tr></thead>
              <tbody>{view.visible.map((row, index) =>
                <TechnicianRow key={row.id} row={row} number={index + 1} now={now} openTicket={openTicket} />
              )}</tbody>
            </table>
          </div>}
      </>}
  </div>
}

function Summary({ counts }) {
  return <div className="tech-summary">
    <div>Tổng số kỹ thuật viên<b>{counts.ALL}</b><small>{counts.ONLINE + counts.LOST} đang trong ca</small></div>
    <div>Trực tuyến (Online)<b>{counts.ONLINE}</b><small>Vừa cập nhật</small></div>
    <div>{LOST_LABEL}<b>{counts.LOST}</b><small>{counts.LOST ? 'Cần kiểm tra thiết bị' : 'Không có cảnh báo'}</small></div>
    <div>Đang xử lý phiếu<b>{counts.BUSY}</b><small>{counts.FREE} kỹ thuật viên đang rảnh</small></div>
  </div>
}

function TechnicianRow({ row, number, now, openTicket }) {
  const { name, location, lost, offline, updatedAt, accuracy, tickets } = row
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('')
  return <tr>
    <td>{number}</td>
    <td><div className="tech-name">
      <span aria-hidden="true">{initials}</span>
      <div>{name}<small title={row.id}>Mã: {row.id}</small></div>
    </div></td>
    <td>{location ? <code>{location.lat.toFixed(6)}, {location.lng.toFixed(6)}</code> : 'Chưa có GPS'}</td>
    <td>{offline ? <span>{row.isActive ? '● Ngoài ca' : '● Ngừng hoạt động'}</span>
      : <span className={lost ? 'tech-lost' : 'tech-online'}>{lost ? '⚠ ' + LOST_LABEL : '● Trực tuyến'}</span>}</td>
    <td>{tickets.length ? tickets.map(ticket =>
      <button key={ticket.id} onClick={() => openTicket(ticket.id)} title={ticket.deviceName}>
        {STATUS_LABELS[ticket.status]} {formatTicketCode(ticket.id)}{ticket.siteName && ' (' + ticket.siteName + ')'}
      </button>) : offline ? '—' : lost ? <>—<small>Đang chờ việc (Không có phiếu)</small></> : <span>Sẵn sàng (Đang đợi việc)</span>}</td>
    <td>{updatedAt ? formatTimeAgo(updatedAt.toMillis(), now) : 'Chưa cập nhật'}
      <small>{lost ? '(Mất kết nối)' : location && accuracy != null && '(±' + Math.round(accuracy) + ' m)'}</small>
    </td>
    <td>{location ? <a href={`https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=17/${location.lat}/${location.lng}`}
      target="_blank" rel="noreferrer">Xem vị trí</a> : '—'}</td>
  </tr>
}
