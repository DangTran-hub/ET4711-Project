import { LoginScreen, useLogin } from '@/features/auth';
import { TicketListScreen } from '@/features/tickets';

export default function Index() {
  const session = useLogin();
  return session.uid
    ? <TicketListScreen uid={session.uid} signOut={session.signOut} />
    : <LoginScreen session={session} />;
}
