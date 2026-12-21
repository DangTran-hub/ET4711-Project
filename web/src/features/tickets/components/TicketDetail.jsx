import { useTicketDetail } from '../hooks/useTickets'
import TicketStatus from './TicketStatus'
import TicketInfo from './TicketInfo'
import TicketHistory from './TicketHistory'

export default function TicketDetail({ id, onBack }) {
  const { ticket, error, events, technician } = useTicketDetail(id)
  return (
    <>
      <h1>
        <button className="ticket-back" aria-label="Quay lại danh sách" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M22 12H2m9-9-9 9 9 9" />
          </svg>
        </button>
        <span>Chi tiết phiếu #{id}</span>
        {ticket && <TicketStatus status={ticket.status} />}
      </h1>
      {error ? <p role="alert">Không tải được phiếu. Vui lòng kiểm tra quyền truy cập.</p>
        : ticket === undefined ? <p role="status">Đang tải phiếu…</p>
        : !ticket ? <p role="status">Không tìm thấy phiếu.</p>
        : <div className="ticket-panels">
          <TicketInfo ticket={ticket} technician={technician} />
          <TicketHistory id={id} ticket={ticket} events={events} technician={technician} />
        </div>}
    </>
  )
}
