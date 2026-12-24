import { formatTicketCode } from '../../../utils/formatTicketCode'
import { STATUS_LABELS } from '../config'
import TicketStatus from './TicketStatus'
import { matchesQueue } from '../dispatch'

export default function TicketList({ tickets: { data, error }, filter, setFilter, openTicket, dispatching }) {
  const tickets = data?.filter(ticket => matchesQueue(ticket, filter, dispatching))

  return (
    <>
      <h1>{dispatching ? 'Giao việc · Chọn phiếu chưa giao' : 'Danh sách sự cố'}</h1>
      {!dispatching && <div className="ticket-filters" role="group" aria-label="Trạng thái">
        {Object.entries({ ALL: 'Tất cả', ...STATUS_LABELS }).map(([status, label]) => (
          <button key={status} data-status={status} aria-pressed={filter === status}
            onClick={() => setFilter(status)}>{label}</button>
        ))}
      </div>}
      {error ? <p role="alert">Không tải được danh sách phiếu.</p>
        : !tickets ? <p role="status">Đang tải phiếu…</p>
        : !tickets.length ? <p role="status">{dispatching ? 'Không có phiếu nào chờ giao.' : 'Chưa có phiếu phù hợp.'}</p>
        : <div className="ticket-list">
          {tickets.map(ticket => (
            <button key={ticket.id} onClick={() => openTicket(ticket.id)}>
              <span>{formatTicketCode(ticket.id)}</span>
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
