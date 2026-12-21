import { useTickets } from '../hooks/useTickets'
import { STATUS_LABELS } from '../config'
import TicketStatus from './TicketStatus'

export default function TicketList({ filter, setFilter, openTicket, onCreate }) {
  const { data, error } = useTickets()
  const tickets = data?.filter(ticket => filter === 'ALL' || ticket.status === filter)

  return (
    <>
      <h1>Điều phối sự cố
        <button className="primary" onClick={onCreate}>Tạo phiếu sự cố mới</button>
      </h1>
      <div className="ticket-filters" role="group" aria-label="Trạng thái">
        {Object.entries({ ALL: 'Tất cả', ...STATUS_LABELS }).map(([status, label]) => (
          <button key={status} data-status={status} aria-pressed={filter === status}
            onClick={() => setFilter(status)}>{label}</button>
        ))}
      </div>
      {error ? <p role="alert">Không tải được danh sách phiếu.</p>
        : !tickets ? <p role="status">Đang tải phiếu…</p>
        : !tickets.length ? <p role="status">Chưa có phiếu phù hợp.</p>
        : <div className="ticket-list">
          {tickets.map(ticket => (
            <button key={ticket.id} onClick={() => openTicket(ticket.id)}>
              <span>#{ticket.id}</span>
              <b>{ticket.deviceName}</b>
              {ticket.siteName}
              <div>
                <TicketStatus status={ticket.status} />
                <time dateTime={ticket.slaDeadline.toDate().toISOString()}>
                  Hạn {ticket.slaDeadline.toDate().toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                </time>
              </div>
            </button>
          ))}
        </div>}
    </>
  )
}
