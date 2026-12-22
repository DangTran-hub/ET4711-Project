import { useTicketDetail } from '../hooks/useTickets'
import TicketStatus from './TicketStatus'
import TicketInfo from './TicketInfo'
import TicketHistory from './TicketHistory'
import AssignmentDialog from './AssignmentDialog'
import useAssignment from '../hooks/useAssignment'

export default function TicketDetail({ id, onBack }) {
  const { ticket, error, events, technician } = useTicketDetail(id)
  const assignment = useAssignment(id)
  const available = ticket?.status === 'OPEN' && !ticket.assignedTo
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
        {available && <button className="primary" disabled={assignment.busy} onClick={assignment.show}>Giao việc</button>}
      </h1>
      {assignment.notice && <p className="assignment-notice" role="status">{assignment.notice}</p>}
      {available && assignment.open && <AssignmentDialog id={id} ticket={ticket} assignment={assignment} />}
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
