const paths = {
  person: 'M4 21a8 8 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  mail: 'M4 5h16q1 0 1 1v13q0 1-1 1H4q-1 0-1-1V6q0-1 1-1ZM3 6l9 6.5L21 6',
  lock: 'M6 10h12q1.5 0 1.5 1.5v8q0 2-1.5 2H6q-1.5 0-1.5-2v-8Q4.5 10 6 10ZM7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14.5v2.5m-1-2h2',
  eye: 'M2 12Q12 -1 22 12Q12 25 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  shield: 'M12 2q4 2.5 8 3v6q0 7-8 11-8-4-8-11V5q4-.5 8-3ZM8 12l3 2 5-5',
  warning: 'M12 4 2 21h20L12 4ZM12 11v4m0 3v.1',
}

export default function Icon({ name, crossed }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <path d={paths[name]} />
      {crossed && <path d="M3 3l18 18" />}
    </svg>
  )
}
