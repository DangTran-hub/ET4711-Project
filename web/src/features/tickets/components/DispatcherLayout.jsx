const items = [
  ['Điều phối sự cố', 'M13 2 3 14h8l-1 8 11-12h-9Z'],
  ['Nghiệm thu', 'M8 4H4v18h16V4h-4M8 2h8v4H8ZM8 13l3 3 5-5'],
  ['Giao việc', 'M8 4H4v18h16V4h-4M8 2h8v4H8ZM8 12h8m-8 5h7'],
  ['Kỹ thuật viên', 'M2 21v-2q0-5 7-5t7 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 3q7 4 0 8m2 4q4 1 4 6'],
  ['Thiết bị', 'M3 4h18v10H3ZM4 17h16v4H4ZM1 9h3m16 0h3M8 18v1m7-1v1'],
  ['Báo cáo', 'M4 2h10l6 6v14H4ZM14 2v6h6M8 13h8m-8 4h8'],
  ['Cài đặt', 'M10 2h4l1 3 4-1 2 4-2 3v2l2 3-2 4-4-1-1 3h-4l-1-3-4 1-2-4 2-3v-2L3 8l2-4 4 1ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
]

export default function DispatcherLayout({ children, logout, browse }) {
  return (
    <div className={browse ? 'dispatcher ticket-browser' : 'dispatcher'}>
      <header>
        <Brand />
        <span>Điều phối và nghiệm thu bảo trì</span>
        <details>
          <summary className="dropdown">Trạm điều phối</summary>
          <button onClick={logout}>Đăng xuất</button>
        </details>
      </header>
      <aside>
        {browse && <Brand />}
        {items.map(([text, path], index) => (
          <div key={text} className={index === 0 ? 'primary' : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d={path} />
            </svg>
            {text}
          </div>
        ))}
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
