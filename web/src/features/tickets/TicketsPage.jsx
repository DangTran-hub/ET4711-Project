import { useState } from 'react'
import CreateTicketPage from './CreateTicketPage'
import DispatcherLayout from './components/DispatcherLayout'
import TicketList from './components/TicketList'
import TicketDetail from './components/TicketDetail'
import useTicketRoute from './hooks/useTicketRoute'
import './tickets.css'
import './ticketViews.css'

export default function TicketsPage({ logout }) {
  const { ticketId, openTicket } = useTicketRoute()
  const [editing, setEditing] = useState(false)
  const [filter, setFilter] = useState('ALL')

  if (editing && !ticketId) {
    return <CreateTicketPage logout={logout} onClose={() => setEditing(false)} onCreated={id => {
      setEditing(false)
      setFilter('ALL')
      openTicket(id)
    }} />
  }
  return (
    <DispatcherLayout logout={logout} browse>
      {ticketId
        ? <TicketDetail key={ticketId} id={ticketId} onBack={() => openTicket(null)} />
        : <TicketList filter={filter} setFilter={setFilter} openTicket={openTicket} onCreate={() => setEditing(true)} />}
    </DispatcherLayout>
  )
}
