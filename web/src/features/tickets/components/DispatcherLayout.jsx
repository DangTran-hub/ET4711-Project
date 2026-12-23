const items = [
  ['Danh sách sự cố', 'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11'],
  ['Nghiệm thu', 'M8 4H4v18h16V4h-4M8 2h8v4H8ZM8 13l3 3 5-5'],
  ['Giao việc', 'M8 4H4v18h16V4h-4M8 2h8v4H8ZM8 12h8m-8 5h7'],
  ['Kỹ thuật viên', 'M2 21v-2q0-5 7-5t7 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 3q7 4 0 8m2 4q4 1 4 6'],
  ['Thiết bị', 'M3 4h18v10H3ZM4 17h16v4H4ZM1 9h3m16 0h3M8 18v1m7-1v1'],
  ['Báo cáo', 'M4 2h10l6 6v14H4ZM14 2v6h6M8 13h8m-8 4h8'],
  ['Cài đặt', 'M10 2h4l1 3 4-1 2 4-2 3v2l2 3-2 4-4-1-1 3h-4l-1-3-4 1-2-4 2-3v-2L3 8l2-4 4 1ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
]

export default function DispatcherLayout({ children, logout, browse, onDispatch, onBrowse, dispatching, onCreate, review, reviewing }) {
  return (
    <div className={reviewing ? 'dispatcher review-layout' : browse ? 'dispatcher ticket-browser' : 'dispatcher'}>
      <header>
        <Brand />
        <span>Điều phối và nghiệm thu bảo trì</span>
        <details>
          <summary className="dropdown">Trạm điều phối</summary>
          <button onClick={logout}>Đăng xuất</button>
        </details>
        <button className="review-bell" onClick={review.open} aria-live="polite"
          aria-label={review.count == null ? 'Nghiệm thu' : review.count + ' phiếu chờ nghiệm thu'}
          title="Phiếu chờ nghiệm thu">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M4 17q2-3 2-8a6 6 0 0 1 12 0q0 5 2 8ZM10 20q2 3 4 0" />
          </svg>
          {!!review.count && !review.viewingOnlyPending && <b>{review.count}</b>}
        </button>
        {reviewing && <svg className="review-avatar" viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="14" r="13" fill="#e5e9ef" />
          <path fill="#56667a" d="M4 22Q14 12 24 22Q14 31 4 22" />
          <ellipse cx="14" cy="11" rx="5" ry="8" fill="#efbd98" />
          <path fill="#303a44" d="M9 11Q6 2 14 3Q22 2 19 11L18 7L10 8Z" />
          <circle cx="24" cy="23" r="4" fill="#21ad72" stroke="white" />
        </svg>}
      </header>
      <aside>
        <Brand />
        <button className="primary create-ticket" onClick={onCreate} disabled={!onCreate}
          aria-current={!browse ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Tạo phiếu sự cố mới
        </button>
        {items.map(([text, path], index) => {
          const action = [onBrowse, review.open, onDispatch][index]
          const Item = action ? 'button' : 'div'
          const active = browse && index === (reviewing ? 1 : dispatching ? 2 : 0)
          return (
            <Item key={text} onClick={action}
              aria-current={active ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                <path d={reviewing && index === 0 ? 'M14 2 3 14h8l-1 8 11-12h-8Z' : path} />
              </svg>
              {reviewing && index === 0 ? 'Điều phối sự cố' : text}
            </Item>
          )
        })}
      </aside>
      <main>{children}</main>
    </div>
  )
}

function Brand() {
  return (
    <strong>
      <svg viewBox="0 0 60 70" fill="none" stroke="currentColor" strokeWidth="5" aria-hidden="true">
        <circle cx="30" cy="22" r="4.5" />
        <path d="M13 3a25 25 0 0 0 0 39m34-39a25 25 0 0 1 0 39M20 11a14 14 0 0 0 0 22m20-22a14 14 0 0 1 0 22M28 26 13 69m19-43 14 43M17 58h25M22 44h15L21 57m2-13 15 13" />
      </svg>
      TrạmLink
    </strong>
  )
}
