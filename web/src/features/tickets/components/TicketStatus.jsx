import { STATUS_LABELS } from '../config'

export default function TicketStatus({ status }) {
  return <span className="ticket-status" data-status={status}>{STATUS_LABELS[status]}</span>
}
