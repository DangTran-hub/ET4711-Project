import { formatTicketCode } from '../../../utils/formatTicketCode'
import { GEOFENCE_RADIUS_M } from '../../tickets/config'
import { distanceMeters } from '../../tickets/dispatch'

function date(value, timeFirst = true) {
  const d = value.toDate()
  const day = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return timeFirst ? time + ', ' + day : day + ' ' + time
}

function coordinates({ lat, lng }) {
  return lat.toFixed(6) + ', ' + lng.toFixed(6)
}

function EvidenceImage({ url, label, retry }) {
  if (url === undefined) return <span role="status">Đang tải ảnh…</span>
  if (!url) return <button onClick={retry}>Không tải được ảnh · Thử lại</button>
  return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={label} /></a>
}

export default function ReviewEvidence({ ticket, report, name, images, retry }) {
  const after = report.photos.find(p => p.phase === 'AFTER')
  const meters = distanceMeters(ticket.location, after.location)
  const completed = report.completedAt.toMillis()
  const minutes = Math.round((completed - ticket.createdAt.toMillis()) / 60000)
  const signature = report.onsiteSignature
  return <>
    <section className="review-summary">
      <b>{formatTicketCode(ticket.id)}</b>
      <div><small>Thiết bị</small>{ticket.deviceName}</div>
      <div><small>Trạm / Mã trạm</small>{ticket.siteName || coordinates(ticket.location)}</div>
      <div><small>Thời hạn SLA</small>{ticket.slaMinutes} phút {minutes >= 0 && '(Hoàn thành trong ' + minutes + ' phút)'}</div>
      <div><small>Kỹ thuật viên</small>{name}</div>
    </section>
    {report.flags.map(flag => <div role="alert" key={flag.code}>
      ⚠ {flag.severity} · {flag.code} {flag.detail}
    </div>)}
    <div className="review-images">
      {['BEFORE', 'AFTER'].map(phase => <div key={phase}>
        {report.photos.filter(p => p.phase === phase).map((p, i) => {
          const label = phase === 'BEFORE' ? 'Ảnh TRƯỚC' : 'Ảnh SAU'
          return <figure key={p.photoId}>
            <EvidenceImage url={images[p.photoId]} label={label + ' ' + (i + 1)} retry={retry} />
            <b>{label}</b>
            <figcaption>{date(p.capturedAt, false)} · {coordinates(p.location)} · GPS: ±{Math.round(p.accuracy)} m · Source: {p.source}</figcaption>
          </figure>
        })}
      </div>)}
    </div>
    <div className="review-panels">
      <section>
        <h2>Thông tin kiểm tra &amp; Ghi chú</h2>
        <div className="review-fields">
          <div><small>Vị trí GPS (ảnh sau)</small>{coordinates(after.location)} · Cách trạm {Math.round(meters)} m
            {meters <= GEOFENCE_RADIUS_M && <em> (Đạt ≤ {GEOFENCE_RADIUS_M} m) ✓</em>}</div>
          <div><small>Thời gian hoàn thành</small>{date(report.completedAt)} ({completed <= ticket.slaDeadline.toMillis() ? 'Đúng hạn' : 'Quá hạn'} SLA)</div>
          <div><small>Thiết bị &amp; Mô tả sự cố</small>{ticket.deviceName} — {ticket.description}</div>
          <div><small>Mã băm SHA-256 (ảnh sau)</small><span title={after.sha256}>{after.sha256.slice(0, 32)}… (Đã xác thực)</span></div>
        </div>
        <div className="review-note"><small>Nội dung công việc / Vật tư thay thế</small>{report.note || 'Không có ghi chú.'}</div>
      </section>
      <section>
        <h2>Xác nhận &amp; Chữ ký</h2>
        <div className="review-signature">
          <div><small>Kỹ thuật viên</small>{name}</div>
          {signature && <EvidenceImage url={images.signature} label="Chữ ký tại trạm" retry={retry} />}
        </div>
        <small>Người xác nhận tại trạm (Cửa hàng / Trạm trưởng)</small>
        {report.onsiteSignerName || 'Chưa ghi nhận'}
        <small>{signature ? 'Đã ký xác nhận lúc ' + date(signature.signedAt) : 'Không có chữ ký tại trạm.'}</small>
      </section>
    </div>
  </>
}
