import { useState } from 'react'
import LocationMap from '../map/components/LocationMap'
import DispatcherLayout from './components/DispatcherLayout'
import TicketForm from './components/TicketForm'
import useCreateTicket from './hooks/useCreateTicket'
import { GEOFENCE_RADIUS_M } from './config'
import './tickets.css'

function TicketEditor({ onClose, onCreated }) {
  const draft = useCreateTicket(onCreated)
  return (
    <>
      <h1>
        Tạo phiếu sự cố mới
        <button aria-label="Đóng" disabled={draft.saving} onClick={onClose}>×</button>
      </h1>
      <div className="ticket-editor">
        <LocationMap location={draft.location} onPick={draft.setLocation} radius={GEOFENCE_RADIUS_M} />
        <TicketForm draft={draft} onClose={onClose} />
      </div>
    </>
  )
}

export default function CreateTicketPage({ logout }) {
  const [editing, setEditing] = useState(true)
  const [ticketId, setTicketId] = useState(null)

  function close(ticketId) {
    setTicketId(ticketId)
    setEditing(false)
  }

  return (
    <DispatcherLayout logout={logout}>
      {editing ? (
        <TicketEditor onClose={() => close(null)} onCreated={close} />
      ) : (
        <>
          <h1>Điều phối sự cố
            <button className="primary" onClick={() => setEditing(true)}>Tạo phiếu sự cố mới</button>
          </h1>
          {ticketId && <p role="status">Đã tạo phiếu {ticketId}</p>}
        </>
      )}
    </DispatcherLayout>
  )
}
