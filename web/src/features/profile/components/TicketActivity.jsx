import { ticketActivity } from '../activity'

function ActivityContent({ tickets, uid }) {
  if (tickets.error) return <p role="alert">Không thể tải thống kê phiếu sự cố.</p>
  if (!tickets.data) return <p role="status">Đang tải thống kê…</p>
  const counts = ticketActivity(tickets.data, uid)
  if (!counts.created) return <p>Bạn chưa tạo phiếu sự cố nào.</p>

  return (
    <dl className="profile-metrics">
      <div><dt>Tổng số phiếu</dt><dd>{counts.created} phiếu</dd></div>
      <div><dt>Đã phân công</dt><dd>{counts.assigned} phiếu</dd></div>
      <div><dt>Chờ nghiệm thu</dt><dd>{counts.pending} phiếu</dd></div>
      <div><dt>Đã nghiệm thu</dt><dd>{counts.approved} phiếu</dd></div>
    </dl>
  )
}

export default function TicketActivity(props) {
  return (
    <section>
      <h2>Thống kê phiếu do bạn tạo</h2>
      <ActivityContent {...props} />
    </section>
  )
}
