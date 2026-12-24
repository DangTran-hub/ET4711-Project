import { useState } from 'react'
import { useSubscription } from '../tickets/hooks/useTickets'
import { watchProfiles } from '../tickets/services/ticketReadService'
import { formatTicketCode } from '../../utils/formatTicketCode'
import useThreadPreview from './hooks/useThreadPreview'
import Conversation from './components/Conversation'
import './chat.css'

function ThreadRow({ thread, active, select }) {
  const { id, name, initials, archived, subtitle } = thread
  const { row, data, error } = useThreadPreview(archived ? null : id)
  return <button ref={row} className="chat-row" aria-current={active} onClick={select}>
    <span className="chat-avatar">{initials}</span>
    <span className="chat-meta">
      <span><b>{name}</b>{archived && <small>#{formatTicketCode(id)}</small>}</span>
      <span>{error ? 'Không tải được tin nhắn' : data?.text ?? subtitle}</span>
    </span>
    {data && <time>{data.createdAt.toDate().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</time>}
  </button>
}

export default function ChatPage({ tickets }) {
  const profiles = useSubscription(watchProfiles, 'chat')
  const [search, setSearch] = useState('')
  const [archived, setArchived] = useState(false)
  const [selected, setSelected] = useState(null)
  const [expanded, setExpanded] = useState(false)
  if (profiles.error || (archived && tickets.error)) return <p role="alert">Không tải được cuộc trò chuyện.</p>
  if (!profiles.data || (archived && !tickets.data)) return <p role="status">Đang tải cuộc trò chuyện…</p>

  const names = new Map(profiles.data.map(p => [p.id, p.displayName]))
  const entries = archived
    ? tickets.data.filter(t => t.assignedTo).map(t => ({ id: t.id, name: names.get(t.assignedTo), subtitle: t.deviceName }))
    : profiles.data.filter(p => p.isActive).map(p => ({ id: p.id, name: p.displayName, subtitle: p.email }))
  const threads = entries.map(entry => {
    const name = entry.name || 'Kỹ thuật viên'
    const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
    return { ...entry, name, initials, archived }
  }).filter(t => [t.name, t.subtitle, archived ? formatTicketCode(t.id) : ''].join(' ')
    .toLowerCase().includes(search.trim().toLowerCase()))
  const current = threads.find(t => t.id === selected) ?? threads[0]
  const prompt = archived ? 'Tìm kỹ thuật viên, mã phiếu' : 'Tìm kỹ thuật viên, email'

  function switchTab(next) {
    setArchived(next)
    setSelected(null)
    setSearch('')
    setExpanded(false)
  }

  return <section className="chat">
    <h1>Trò chuyện kỹ thuật</h1>
    <div className="chat-grid" data-expanded={expanded && !!current}>
      <div className="chat-list">
        <label>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" aria-label={prompt} placeholder={prompt + '…'}
            value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <div className="chat-tabs">
          <button aria-pressed={!archived} onClick={() => switchTab(false)}>Tin nhắn riêng</button>
          <button aria-pressed={archived} onClick={() => switchTab(true)}>Lịch sử theo phiếu</button>
        </div>
        {!threads.length && <p role="status">Không tìm thấy kết quả.</p>}
        {threads.map(thread => <ThreadRow key={archived + thread.id} thread={thread} active={thread === current}
          select={() => { setSelected(thread.id); setExpanded(true) }} />)}
      </div>
      {current && <Conversation key={archived + current.id} expanded={expanded} {...current} back={() => setExpanded(false)} />}
    </div>
  </section>
}
