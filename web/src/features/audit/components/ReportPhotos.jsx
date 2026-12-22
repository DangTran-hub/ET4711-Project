import { useReport } from '../hooks/useReport'
import '../report.css'

export default function ReportPhotos({ ticketId, reportId }) {
  const { report, images, error, retry } = useReport(ticketId, reportId)
  return (
    <section className="report-photos">
      <h2>Ảnh nghiệm thu</h2>
      {error ? <p role="alert">Không tải được báo cáo. <button onClick={retry}>Thử lại</button></p>
        : report === undefined ? <p role="status">Đang tải báo cáo…</p>
        : !report?.photos.length ? <p>Chưa có ảnh nghiệm thu.</p>
        : <>
          {report.note && <p>{report.note}</p>}
          {report.flags.map(flag => <p key={flag.code} className="report-warning">
            ⚠ {flag.severity} · {flag.code} {flag.detail}
          </p>)}
          <div className="report-pair">
            {['BEFORE', 'AFTER'].map(phase => <div key={phase}>
              <h3>{phase === 'BEFORE' ? 'Trước xử lý' : 'Sau xử lý'}</h3>
              {report.photos.filter(p => p.phase === phase).map((p, i) => {
                const url = images?.[p.photoId]
                return <figure key={p.photoId}>
                  {url === undefined ? <p>Đang tải ảnh…</p> : !url ?
                    <button onClick={retry}>Không tải được ảnh · Thử lại</button> :
                    <a href={url} target="_blank" rel="noreferrer">
                      <img src={url} alt={'Ảnh ' + (phase === 'BEFORE' ? 'trước ' : 'sau ') + (i + 1)} />
                    </a>}
                  <figcaption>
                    {p.capturedAt.toDate().toLocaleString('vi-VN')}<br />
                    GPS {p.location.lat}, {p.location.lng} · ±{Math.round(p.accuracy)} m
                    {p.heading != null && ' · ' + p.heading.toFixed(1) + '°'}
                  </figcaption>
                </figure>
              })}
            </div>)}
          </div>
        </>}
    </section>
  )
}
