import LocationMap from '../map/components/LocationMap'
import DispatcherLayout from './components/DispatcherLayout'
import TicketForm from './components/TicketForm'
import useCreateTicket from './hooks/useCreateTicket'
import { GEOFENCE_RADIUS_M } from './config'

export default function CreateTicketPage({ logout, onClose, onCreated, onAccount, onTechnicians, onDispatch, review }) {
  const draft = useCreateTicket(onCreated)
  function leaveDraft(navigate) {
    if (!draft.saving && window.confirm('Bỏ phiếu đang soạn?')) navigate()
  }
  return (
    <DispatcherLayout logout={logout} review={{ ...review, open: () => leaveDraft(review.open) }} onBrowse={() => leaveDraft(onClose)}
      onAccount={() => leaveDraft(onAccount)} onTechnicians={() => leaveDraft(onTechnicians)} onDispatch={() => leaveDraft(onDispatch)}>
      <h1>
        Tạo phiếu sự cố mới
        <button aria-label="Đóng" disabled={draft.saving} onClick={onClose}>×</button>
      </h1>
      <div className="ticket-editor">
        <LocationMap location={draft.location} onPick={draft.setLocation}
          onPlaceSelect={draft.selectPlace} radius={GEOFENCE_RADIUS_M} />
        <TicketForm draft={draft} onClose={onClose} />
      </div>
    </DispatcherLayout>
  )
}
