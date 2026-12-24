import { formatTicketCode } from '../../utils/formatTicketCode'
import { useState } from 'react'
import { useSubscription } from '../tickets/hooks/useTickets'
import { watchTechnician } from '../tickets/services/ticketReadService'
import TicketStatus from '../tickets/components/TicketStatus'
import { useReport } from './hooks/useReport'
import { watchAttempts } from './services/reportService'
import ReviewEvidence from './components/ReviewEvidence'
import ReviewActions from './components/ReviewActions'

export default function ReviewPage({ ticket, pending, error, openReview }) {
  if (error) return <p role="alert">Không tải được danh sách nghiệm thu.</p>
  if (!pending) return <p role="status">Đang tải phiếu…</p>
  if (!ticket?.currentReportId) return <>
    <h1>Nghiệm thu hiện trường</h1>
    <p role="status">Không có báo cáo để nghiệm thu.</p>
    {!!pending.length && <button onClick={() => openReview(pending[0].id)}>Xem phiếu chờ duyệt</button>}
  </>
  return <Review key={ticket.currentReportId} ticket={ticket} pending={pending} openReview={openReview} />
}

function Review({ ticket, pending, openReview }) {
  const [id, setId] = useState(ticket.currentReportId)
  const technician = useSubscription(watchTechnician, ticket.assignedTo)
  const attempts = useSubscription(watchAttempts, ticket.reportAttemptCount > 1 && ticket.id)
  const current = id === ticket.currentReportId
  return <>
    <div className="review-heading">
      <div>
        <h1>Nghiệm thu hiện trường</h1>
        Kiểm tra và phê duyệt kết quả xử lý sự cố tại trạm
      </div>
      {pending.some(t => t.id !== ticket.id) &&
        <select aria-label="Phiếu chờ duyệt" value={ticket.id} onChange={e => openReview(e.target.value)}>
          {!pending.some(t => t.id === ticket.id) && <option value={ticket.id}>{formatTicketCode(ticket.id)}</option>}
          {pending.map(t => <option key={t.id} value={t.id}>{formatTicketCode(t.id)} · {t.deviceName}</option>)}
        </select>}
      {attempts.error ? <span role="alert">Không tải được lịch sử.</span> : attempts.data &&
        <select aria-label="Lần gửi" value={id} onChange={e => setId(e.target.value)}>
          {attempts.data.map(a => <option key={a.id} value={a.id}>Lần {a.attempt}</option>)}
        </select>}
      <TicketStatus status={current ? ticket.status : 'REJECTED'} />
    </div>
    <Submission key={id} id={id} ticket={ticket} current={current}
      name={technician.data || ticket.assignedTo} />
  </>
}

function Submission({ ticket, id, current, name }) {
  const { report, images = {}, error, retry } = useReport(ticket.id, id, true)
  if (error || (report && (report.technicianUid !== ticket.assignedTo ||
      (current && report.attempt !== ticket.reportAttemptCount)))) {
    return <p role="alert">Không tải được báo cáo hợp lệ. <button onClick={retry}>Thử lại</button></p>
  }
  if (report === undefined) return <p role="status">Đang tải báo cáo…</p>
  if (!report || !['BEFORE', 'AFTER'].every(phase => report.photos.some(p => p.phase === phase))) {
    return <p role="alert">Báo cáo thiếu ảnh nghiệm thu. <button onClick={retry}>Thử lại</button></p>
  }
  const ready = report.photos.every(p => images[p.photoId]) && (!report.onsiteSignature || !!images.signature)
  return <>
    <ReviewEvidence ticket={ticket} name={name} report={report} images={images} retry={retry} />
    <ReviewActions id={id} ready={ready} report={report}
      pending={current && ticket.status === 'PENDING_REVIEW' && report.status === 'PENDING_REVIEW'} />
  </>
}
