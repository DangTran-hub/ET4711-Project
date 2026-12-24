import { useState } from 'react'
import CreateTicketPage from './CreateTicketPage'
import DispatcherLayout from './components/DispatcherLayout'
import TicketList from './components/TicketList'
import TicketDetail from './components/TicketDetail'
import useTicketRoute from './hooks/useTicketRoute'
import { useTickets } from './hooks/useTickets'
import { ReviewPage } from '../audit'
import TechnicianList from './components/TechnicianList'
import './tickets.css'
import './ticketViews.css'
import '../audit/review.css'
import './technicians.css'
import CreateTechnician from '../accounts/CreateTechnician'
import ChatPage from '../chat/ChatPage'
import ProfilePage from '../profile/ProfilePage'

export default function TicketsPage({ profile, logout }) {
  const [filter, setFilter] = useState('ALL')
  const tickets = useTickets()
  const pending = tickets.data?.filter(ticket => ticket.status === 'PENDING_REVIEW')
    .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis())
  const { ticketId, openTicket, reviewing, reviewId, openReview, dispatching, openDispatch,
    chatting, account, openAccount, creatingTechnician, addTechnician, technicians, openTechnicians, assign, editing, openCreate } = useTicketRoute(pending?.[0]?.id)
  const selected = pending?.find(ticket => ticket.id === ticketId) ?? pending?.[0]
  const review = { count: pending?.length, open: () => openReview(selected?.id),
    viewingOnlyPending: reviewing && pending?.length === 1 && selected.id === reviewId }

  if (chatting) {
    return <DispatcherLayout browse chatting logout={logout} review={review} onAccount={openAccount}
      onTechnicians={openTechnicians} onCreate={openCreate} onDispatch={openDispatch} onBrowse={() => openTicket(null)}>
      <ChatPage tickets={tickets} />
    </DispatcherLayout>
  }

  if (reviewing) {
    return <DispatcherLayout logout={logout} onAccount={openAccount} onTechnicians={openTechnicians} browse reviewing review={review} onBrowse={() => openTicket(null)}
      onDispatch={openDispatch} onCreate={openCreate}>
      <ReviewPage pending={pending} error={tickets.error} openReview={openReview}
        ticket={reviewId ? tickets.data?.find(ticket => ticket.id === reviewId) : selected} />
    </DispatcherLayout>
  }

  if (ticketId) {
    return <TicketDetail key={ticketId} id={ticketId} logout={logout} onAccount={openAccount} onTechnicians={openTechnicians} assign={assign} review={review}
      onCreate={openCreate} onDispatch={openDispatch} onBrowse={() => openTicket(null)} />
  }

  if (editing) {
    return <CreateTicketPage logout={logout} onAccount={openAccount} onTechnicians={openTechnicians} review={review} onDispatch={openDispatch} onClose={() => openTicket(null)} onCreated={id => {
      setFilter('ALL')
      openTicket(id)
    }} />
  }
  return (
    <DispatcherLayout logout={logout} onAccount={openAccount} onTechnicians={openTechnicians} browse creatingTechnician={creatingTechnician} account={account} technicians={technicians} review={review} dispatching={dispatching} onCreate={openCreate}
      onBrowse={() => { setFilter('ALL'); if (dispatching || technicians || account) openTicket(null) }}
      onDispatch={dispatching ? undefined : openDispatch}>
      {account ? <ProfilePage profile={profile} tickets={tickets} logout={logout} /> :
        creatingTechnician ? <CreateTechnician back={openTechnicians} /> :
        technicians ? <TechnicianList addTechnician={addTechnician} openTicket={openTicket} /> :
        <TicketList tickets={tickets} filter={filter} setFilter={setFilter} openTicket={openTicket} dispatching={dispatching} />}
    </DispatcherLayout>
  )
}
