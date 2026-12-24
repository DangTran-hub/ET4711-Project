import { formatDuration, formatTimeAgo } from '../../../utils/formatTimeAgo'
import { formatTicketCode } from '../../../utils/formatTicketCode'
import { useEffect, useRef, useState } from 'react'
import useRoster from '../hooks/useRoster'
import useSla from '../hooks/useSla'
import { filterRoster, signalLost } from '../dispatch'
import { LOCATION_STALE_AFTER_S } from '../config'
import '../assignment.css'

function TicketSummary({ id, ticket }) {
  const sla = useSla(ticket)
  return (
    <div className="assign-summary">
      <div><b>{formatTicketCode(id)}</b> Tạo lúc {ticket.createdAt.toDate().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
        <span>Chưa giao</span>
      </div>
      <dl>
        <div><dt>Trạm / Mã trạm</dt><dd>{ticket.siteName || '—'}</dd></div>
        <div><dt>Công việc</dt><dd>{ticket.description}</dd></div>
        <div><dt>Thiết bị</dt><dd>{ticket.deviceName}</dd></div>
        <div><dt>Thời hạn SLA</dt><dd>{ticket.slaMinutes} phút ({sla[0].toUpperCase() + sla.slice(1)})</dd></div>
      </dl>
    </div>
  )
}

function TechnicianRow({ person, now, selected, select, busy }) {
  const { name, accuracy, updatedAt } = person
  const stale = signalLost(updatedAt, now)
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('')
  return (
    <label className="assign-row">
      <input type="radio" name="technician" checked={selected} disabled={busy}
        aria-label={name} onChange={() => select(person.id)} />
      <span><i>{initials}</i>{name}</span>
      <span className={stale ? 'lost' : 'online'}>
        {stale ? '⚠ Mất tín hiệu > ' + formatDuration(LOCATION_STALE_AFTER_S) : 'Trực tuyến'}
      </span>
      <b>{person.distance}</b>
      <span>{person.jobs} phiếu</span>
      <span>{!updatedAt ? 'Chưa cập nhật' : <>
        {stale ? 'Cập nhật ' : accuracy != null && '±' + Math.round(accuracy) + ' m · '}{formatTimeAgo(updatedAt.toMillis(), now)}
      </>}</span>
    </label>
  )
}

export default function AssignmentDialog({ id, ticket, assignment }) {
  const dialog = useRef(null)
  const [search, setSearch] = useState('')
  const [uid, select] = useState(null)
  const { rows, error, now } = useRoster(ticket.location)
  const visible = filterRoster(rows ?? [], search)
  const selected = visible.find(person => person.id === uid)
  const { busy, close, submit } = assignment

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className="assignment" aria-labelledby="assign-title"
      onCancel={event => { event.preventDefault(); if (!busy) close() }}>
      <div className="assign-title">
        <button disabled={busy} onClick={close} aria-label="Đóng">×</button>
        <h3 id="assign-title">Giao việc</h3>
        Chọn kỹ thuật viên phụ trách xử lý sự cố
      </div>
      <div className="assign-body">
        <TicketSummary id={id} ticket={ticket} />
        <div className="assign-heading">Chọn kỹ thuật viên đang trực
          {rows && <span>{rows.length} người đang trực</span>}
        </div>
        <div className="assign-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="10" cy="10" r="8" /><path d="m16 16 6 6" />
          </svg>
          <input type="search" aria-label="Tìm kiếm kỹ thuật viên" disabled={busy} value={search}
            onChange={event => setSearch(event.target.value)} placeholder="Tìm kiếm kỹ thuật viên theo tên, khoảng cách..." />
        </div>
        {error ? <p role="alert">Không tải được danh sách kỹ thuật viên.</p>
          : !rows ? <p role="status">Đang tải danh sách…</p>
          : !visible.length ? <p role="status">{rows.length ? 'Không tìm thấy kỹ thuật viên.' : 'Chưa có kỹ thuật viên đang trực.'}</p>
          : <div className="assign-list" role="radiogroup" aria-label="Kỹ thuật viên đang trực">
            <div className="assign-row" aria-hidden="true">
              <span /><span>Kỹ thuật viên</span><span>Trạng thái</span>
              <span>Khoảng cách</span><span>Việc hiện tại</span><span>GPS / Cập nhật</span>
            </div>
            {visible.map(person => <TechnicianRow key={person.id} person={person} now={now}
              selected={selected === person} select={select} busy={busy} />)}
          </div>}
        {assignment.error && <p role="alert">{assignment.error}</p>}
        <div className="assign-note">Hệ thống sẽ thử gửi thông báo FCM đến ứng dụng của kỹ thuật viên khi giao việc.</div>
      </div>
      <footer>
        <button disabled={busy} onClick={close}>Hủy</button>
        <button className="primary" disabled={busy || !selected || !!error} onClick={() => submit(selected)}>
          {busy ? 'Đang giao việc…' : 'Xác nhận giao việc'}
        </button>
      </footer>
    </dialog>
  )
}
