import LocationMap from '../map/components/LocationMap'
import DispatcherLayout from './components/DispatcherLayout'
import TicketForm from './components/TicketForm'
import useCreateTicket from './hooks/useCreateTicket'
import { GEOFENCE_RADIUS_M } from './config'

function TicketEditor({ onClose, onCreated }) {
  const draft = useCreateTicket(onCreated)
  return (
    <>
      <h1>
        Tạo phiếu sự cố mới
        <button aria-label="Đóng" disabled={draft.saving} onClick={onClose}>×</button>
      </h1>
      <div className="ticket-editor">
        <LocationMap location={draft.location} onPick={draft.setLocation}
          onPlaceSelect={draft.selectPlace} radius={GEOFENCE_RADIUS_M} />
        <TicketForm draft={draft} onClose={onClose} />
      </div>
    </>
  )
}

export default function CreateTicketPage({ logout, onClose, onCreated }) {
  return (
    <DispatcherLayout logout={logout}>
      <TicketEditor onClose={onClose} onCreated={onCreated} />
    </DispatcherLayout>
  )
}
