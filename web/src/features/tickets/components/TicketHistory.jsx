import { STATUS_LABELS } from '../config'

const EVENT_LABELS = {
  CREATED: 'Tạo phiếu',
  ARCHIVED: 'Đã lưu trữ phiếu',
  ASSIGNED: 'Đã giao việc',
  CHECKED_IN: STATUS_LABELS.IN_PROGRESS,
  SUBMITTED: 'Chờ nghiệm thu',
  APPROVED: 'Đã nghiệm thu',
  REJECTED: 'Yêu cầu làm lại',
  ESCALATED: 'Quá hạn SLA',
}

function eventDetail(event, ticket, technician) {
  const details = []
  if (event.type === 'CREATED') details.push(ticket.description)
  if (event.type === 'ASSIGNED' && technician.data) details.push('Cho ' + technician.data)
  if (event.type === 'CHECKED_IN') {
    details.push((technician.data || 'Kỹ thuật viên') + ' đã đến hiện trường')
    if (event.data?.distanceM != null) details.push('Cách vị trí sự cố ' + event.data.distanceM + ' m')
  }
  if (event.note) details.push(event.note)
  return details.join(' · ')
}

export default function TicketHistory({ id, ticket, events, technician }) {
  return (
    <section className="ticket-history">
      <h2>Lịch sử xử lý</h2>
      {events.error ? <p role="alert">Không tải được lịch sử.</p>
        : !events.data ? <p role="status">Đang tải lịch sử…</p>
        : !events.data.length ? <p role="status">Chưa có lịch sử xử lý.</p>
        : <ol>
          {events.data.map(event => {
            const date = event.at.toDate()
            return (
              <li key={event.id} data-event={event.type}>
                <time dateTime={date.toISOString()} title={date.toLocaleString('vi-VN')}>
                  {date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  {date.toDateString() !== ticket.createdAt.toDate().toDateString() &&
                    <small>{date.toLocaleDateString('vi-VN')}</small>}
                </time>
                <div>
                  <b>{EVENT_LABELS[event.type]}{event.type === 'CREATED' && ' #' + id}</b>
                  {eventDetail(event, ticket, technician)}
                </div>
              </li>
            )
          })}
        </ol>}
    </section>
  )
}
