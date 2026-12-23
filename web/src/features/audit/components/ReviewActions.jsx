import { useRef } from 'react'
import useDecision from '../hooks/useDecision'

export default function ReviewActions({ id, pending, report, ready }) {
  const { busy, error, result, submit } = useDecision(id)
  const dialog = useRef(null)

  function approve() {
    if (!report.flags.length || window.confirm('Báo cáo có cảnh báo bất thường. Bạn vẫn muốn phê duyệt?')) submit()
  }

  if (!pending || result) return <footer role="status">
    {result?.notificationSent === false ? 'Đã yêu cầu làm lại. Không gửi được thông báo đến thiết bị.'
      : report.rejectReason ? 'Lý do yêu cầu làm lại: ' + report.rejectReason
      : result?.ticketStatus === 'REJECTED' ? 'Đã yêu cầu làm lại.'
      : result?.ticketStatus === 'APPROVED' ? 'Đã phê duyệt phiếu.' : 'Báo cáo đã được xử lý.'}
  </footer>

  return <footer>
    {error ? <span role="alert">{error}</span>
      : <span>Lưu ý: Kiểm tra đầy đủ ảnh hiện trường, tọa độ và chữ ký (nếu có).</span>}
    <button disabled={busy} onClick={() => dialog.current.showModal()}>Yêu cầu làm lại</button>
    <button disabled={busy || !ready} onClick={approve}>{busy ? 'Đang gửi…' : 'Phê duyệt'}</button>
    <dialog ref={dialog} aria-label="Yêu cầu làm lại">
      <form onSubmit={e => {
        e.preventDefault()
        const reason = e.currentTarget.elements.reason
        if (!reason.value.trim()) return reason.focus()
        dialog.current.close()
        submit(reason.value)
      }}>
        <label>Lý do yêu cầu làm lại<textarea required name="reason" rows="4" /></label>
        <button type="button" onClick={() => dialog.current.close()}>Hủy</button>
        <button type="submit">Gửi yêu cầu</button>
      </form>
    </dialog>
  </footer>
}
