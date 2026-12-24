import Brand from '../../accounts/Brand'
import logo from '../../../assets/tramlink.svg'

function openChat() {
  window.history.pushState(null, '', '/tro-chuyen')
  window.dispatchEvent(new PopStateEvent('popstate'))
}

const createLabel = 'Tạo phiếu sự cố mới'
const items = [
  ['Danh sách sự cố', 'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11'],
  ['Nghiệm thu', 'M8 4H4v18h16V4h-4M8 2h8v4H8ZM8 13l3 3 5-5'],
  ['Giao việc', 'M8 4H4v18h16V4h-4M8 2h8v4H8ZM8 12h8m-8 5h7'],
  ['Kỹ thuật viên', 'M2 21v-2q0-5 7-5t7 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 3q7 4 0 8m2 4q4 1 4 6'],
  ['Trò chuyện', 'M3 4h18v14H8l-5 4z'],
  ['Thiết bị', 'M3 4h18v10H3ZM4 17h16v4H4ZM1 9h3m16 0h3M8 18v1m7-1v1'],
  ['Báo cáo', 'M4 2h10l6 6v14H4ZM14 2v6h6M8 13h8m-8 4h8'],
  ['Cài đặt', 'M10 2h4l1 3 4-1 2 4-2 3v2l2 3-2 4-4-1-1 3h-4l-1-3-4 1-2-4 2-3v-2L3 8l2-4 4 1ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['Tài khoản', 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 19q1-5 7-5t7 5'],
]

export default function DispatcherLayout({ children, creatingTechnician, chatting, logout, browse, account, onAccount, technicians, onTechnicians, onDispatch, onBrowse, dispatching, onCreate, review, reviewing }) {
  const activeIndex = chatting ? 4 : account ? 8 : technicians ? 3 : reviewing ? 1 : dispatching ? 2 : 0
  return (
    <div className={creatingTechnician ? 'dispatcher workspace ticket-browser provisioning' : reviewing ? 'dispatcher workspace review-layout' : browse ? 'dispatcher workspace ticket-browser' : 'dispatcher'}>
      <header>
        <strong>{creatingTechnician ? <Brand /> : <img src={logo} alt="TrạmLink" />}</strong>
        <span>{browse ? items[activeIndex][0] : createLabel}</span>
        {creatingTechnician && <span>Tạo tài khoản mới</span>}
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
      </header>
      <aside>
        {creatingTechnician && <Brand />}
        <button className="primary create-ticket" onClick={onCreate} disabled={!onCreate}
          aria-current={!browse ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {createLabel}
        </button>
        {items.map(([text, path], index) => {
          const action = [onBrowse, review.open, onDispatch, onTechnicians, openChat, null, null, null, onAccount][index]
          const Item = action ? 'button' : 'div'
          const active = browse && index === activeIndex
          return (
            <Item key={text} onClick={action}
              aria-current={active ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                <path d={path} />
              </svg>
              {text}
              {creatingTechnician && active && <small>Tạo tài khoản</small>}
            </Item>
          )
        })}
      </aside>
      <main key={activeIndex}>{children}</main>
    </div>
  )
}
