import { LoginScreen, useLogin } from '@/features/auth';
import { TicketListScreen } from '@/features/tickets';

export default function Index() {
  const session = useLogin();
  return session.profile
    ? <TicketListScreen {...session.profile} signOut={session.signOut} />
    : <LoginScreen session={session} />;
}
