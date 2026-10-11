import { Redirect } from 'expo-router';
import { useSession } from '@/features/auth/SessionProvider';
import { entryDestination } from '@/features/auth/model';
export default function Entry() {
  const { session } = useSession();
  return <Redirect href={entryDestination(session)} />;
}
