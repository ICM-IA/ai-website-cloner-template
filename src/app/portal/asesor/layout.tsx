import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export default async function AsesorLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session || session.user.role !== 'ADVISOR') {
    redirect('/portal');
  }
  return <>{children}</>;
}
