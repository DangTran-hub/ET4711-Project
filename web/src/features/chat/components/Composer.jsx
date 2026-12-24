import { useRef } from 'react'
import useComposer from '../hooks/useComposer'

const CHAT_TEXT_MAX = 1000
const replies = [
  ['✓', 'Đã nhận báo cáo', 'Đã nhận báo cáo, anh đang kiểm tra trên hệ thống.'],
  ['△', 'Yêu cầu chụp lại ảnh', 'Vui lòng chụp lại ảnh hiện trường rõ hơn.'],
  ['⌖', 'Yêu cầu cập nhật GPS', 'Vui lòng cập nhật vị trí GPS tại trạm.'],
]

export default function Composer({ technicianUid, name }) {
  const { text, setText, busy, error, submit } = useComposer(technicianUid)
  const input = useRef(null)
  return <form className="composer" onSubmit={submit}>
    <div className="quick">
      {replies.map(([icon, label, draft]) => <button key={label} type="button" disabled={busy}
        onClick={() => { setText(draft); input.current.focus() }}><span aria-hidden="true">{icon}</span>{label}</button>)}
    </div>
    {error && <div role="alert">{error}</div>}
    <div className="chat-input">
      <input ref={input} aria-label="Tin nhắn" placeholder={'Nhập tin nhắn đến ' + name + '… (Nhấn Enter để gửi)'}
        value={text} maxLength={CHAT_TEXT_MAX} readOnly={busy} onChange={e => setText(e.target.value)} />
      <button disabled={busy || !text.trim()} aria-label="Gửi tin nhắn">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 19 9-19 9 3-9zM6 12h16"/></svg>
      </button>
    </div>
  </form>
}
