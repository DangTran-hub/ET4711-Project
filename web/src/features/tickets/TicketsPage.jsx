import { useState } from 'react'
import CreateTicketPage from './CreateTicketPage'
import DispatcherLayout from './components/DispatcherLayout'
import TicketList from './components/TicketList'
import TicketDetail from './components/TicketDetail'
import useTicketRoute from './hooks/useTicketRoute'
import './tickets.css'
import './ticketViews.css'

export default function TicketsPage({ logout }) {
  const { ticketId, openTicket, dispatching, openDispatch, assign, editing, openCreate } = useTicketRoute()
  const [filter, setFilter] = useState('ALL')

  if (ticketId) {
    return <TicketDetail key={ticketId} id={ticketId} logout={logout} assign={assign}
      onCreate={openCreate} onDispatch={openDispatch} onBrowse={() => openTicket(null)} />
  }

  if (editing) {
    return <CreateTicketPage logout={logout} onDispatch={openDispatch} onClose={() => openTicket(null)} onCreated={id => {
      setFilter('ALL')
      openTicket(id)
    }} />
  }
  return (
    <DispatcherLayout logout={logout} browse dispatching={dispatching} onCreate={openCreate}
      onBrowse={() => { setFilter('ALL'); if (dispatching) openTicket(null) }}
      onDispatch={dispatching ? undefined : openDispatch}>
      <TicketList filter={filter} setFilter={setFilter} openTicket={openTicket} dispatching={dispatching} />
    </DispatcherLayout>
  )
}
