import { useEffect, useRef } from 'react'
import { useSubscription } from '../../tickets/hooks/useTickets'
import { formatTicketCode } from '../../../utils/formatTicketCode'
import { watchArchive, watchMessages } from '../services/chatService'
import Composer from './Composer'

function time(timestamp) {
  return timestamp.toDate().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

function History({ expanded, rows, initials }) {
  const log = useRef(null)
  const last = rows.at(-1)?.id
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [last, expanded])

  return <div className="chat-log" role="log" ref={log}>
    {!rows.length && <p>Chưa có tin nhắn.</p>}
    {rows.map((row, i) => {
      const date = row.createdAt.toDate().toLocaleDateString('vi-VN')
      const previous = rows[i - 1]?.createdAt.toDate().toLocaleDateString('vi-VN')
      const outgoing = row.senderRole === 'DISPATCHER'
      return <div key={row.id}>
        {date !== previous && <div className="chat-date">{date}</div>}
        <div className={outgoing ? 'chat-message outgoing' : 'chat-message'}>
          {!outgoing && <span className="chat-avatar">{initials}</span>}
          <span className="bubble">{row.text}</span>
          <time>{row.pending ? 'Đang gửi…' : time(row.createdAt)}</time>
        </div>
      </div>
    })}
  </div>
}

export default function Conversation({ expanded, id, archived, name, initials, subtitle, back }) {
  const { data, error } = useSubscription(archived ? watchArchive : watchMessages, id)
  return <div className="conversation">
    <div className="chat-top">
      <button className="chat-back" onClick={back} aria-label="Danh sách trò chuyện">←</button>
      <span className="chat-avatar">{initials}</span>
      <div className="chat-meta"><b>{name}</b>{subtitle}</div>
      <div className="chat-ticket">
        {archived ? <><small>#{formatTicketCode(id)}</small>Lịch sử chung · Chỉ xem</> : 'Tin nhắn riêng'}
      </div>
    </div>
    {error ? <p role="alert">Không tải được tin nhắn. Kiểm tra quyền truy cập.</p>
      : !data ? <p role="status">Đang tải tin nhắn…</p>
      : <History expanded={expanded} rows={data} initials={initials} />}
    {!archived && data && <Composer technicianUid={id} name={name} />}
  </div>
}
