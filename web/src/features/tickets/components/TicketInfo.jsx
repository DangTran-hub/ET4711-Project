import LocationMap from '../../map/components/LocationMap'
import { GEOFENCE_RADIUS_M } from '../config'
import useSla from '../hooks/useSla'

export default function TicketInfo({ ticket, technician }) {
  const sla = useSla(ticket)
  const rows = [
    ['Thiết bị', 'M2 14 6 3h12l4 11v7H2ZM2 14h20M5 8h14M6 17h2m8 0h2', ticket.deviceName],
    ['Sự cố', 'M4 2h11l5 5v15H4ZM14 2v6h6M8 12h8m-8 5h8', ticket.description],
    ['Kỹ thuật viên', 'M3 22v-3q0-5 9-5t9 5v3M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
      !ticket.assignedTo ? 'Chưa giao' : technician.error ? 'Không tải được' : technician.data ?? ticket.assignedTo],
    ['Tọa độ', 'M12 1v5m0 12v5M1 12h5m12 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M11 12h2',
      ticket.location.lat.toFixed(6) + ', ' + ticket.location.lng.toFixed(6)],
    ['Trạm', 'M12 18S5 11 5 8a7 7 0 1 1 14 0q0 4-7 10ZM14 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0M4 11 1 22h22l-3-11', ticket.siteName || '—'],
    ['SLA', 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 5v7l5 3',
      <>{ticket.slaMinutes} phút <b>({sla})</b></>],
  ]
  return (
    <section className="ticket-info">
      <h2>Thông tin thiết bị</h2>
      <dl>
        {rows.map(([label, icon, value]) => (
          <div key={label}>
            <dt>
              <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none" aria-hidden="true">
                <path d={icon} />
              </svg>
              {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <LocationMap location={ticket.location} radius={GEOFENCE_RADIUS_M} />
    </section>
  )
}
