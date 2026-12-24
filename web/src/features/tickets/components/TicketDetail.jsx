import { formatTicketCode } from '../../../utils/formatTicketCode'
import { useTicketDetail } from '../hooks/useTickets'
import TicketStatus from './TicketStatus'
import TicketInfo from './TicketInfo'
import TicketHistory from './TicketHistory'
import AssignmentDialog from './AssignmentDialog'
import useAssignment from '../hooks/useAssignment'
import useArchive from '../hooks/useArchive'
import DispatcherLayout from './DispatcherLayout'
import { isUnassigned } from '../dispatch'
import { ReportPhotos } from '../../audit'

export default function TicketDetail({ id, logout, assign, onAccount, onTechnicians, onDispatch, onBrowse, onCreate, review }) {
  const { ticket, error, events, technician } = useTicketDetail(id)
  const assignment = useAssignment(id, assign)
  const archive = useArchive(id)
  const available = isUnassigned(ticket)
  const busy = assignment.busy || (available && archive.busy)
  return (
    <DispatcherLayout logout={logout} browse review={review} onBrowse={onBrowse} dispatching={assign} onCreate={onCreate}
      onAccount={busy ? undefined : onAccount} onTechnicians={busy ? undefined : onTechnicians} onDispatch={busy ? undefined : available ? assignment.show : onDispatch}>
      <h1>
        <button className="ticket-back" aria-label="Quay lại danh sách" onClick={assign ? onDispatch : onBrowse}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M22 12H2m9-9-9 9 9 9" />
          </svg>
        </button>
        <span>Chi tiết phiếu {formatTicketCode(id)}</span>
        {ticket && <TicketStatus status={ticket.status} />}
        {available && <>
          <button className="archive-ticket" disabled={busy} onClick={archive.confirm}>Lưu trữ</button>
          <button className="primary" disabled={busy} onClick={assignment.show}>Giao việc</button>
        </>}
      </h1>
      {archive.error && <p role="alert">{archive.error}</p>}
      {ticket?.status === 'ARCHIVED' && <p role="status">Phiếu đã được lưu trữ. Bạn có thể xem lại lịch sử bên dưới.</p>}
      {assignment.notice && <p className="assignment-notice" role="status">{assignment.notice}</p>}
      {available && assignment.open && <AssignmentDialog id={id} ticket={ticket} assignment={assignment} />}
      {error ? <p role="alert">Không tải được phiếu. Vui lòng kiểm tra quyền truy cập.</p>
        : ticket === undefined ? <p role="status">Đang tải phiếu…</p>
        : !ticket ? <p role="status">Không tìm thấy phiếu.</p>
        : <div className="ticket-panels">
          {ticket.currentReportId && <ReportPhotos key={ticket.currentReportId}
            ticketId={id} reportId={ticket.currentReportId} />}
          <TicketInfo ticket={ticket} technician={technician} />
          <TicketHistory id={id} ticket={ticket} events={events} technician={technician} />
        </div>}
    </DispatcherLayout>
  )
}
