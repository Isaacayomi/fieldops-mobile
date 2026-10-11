import { useLocalSearchParams } from 'expo-router';
import { JobDetailScreen } from '@/features/work-orders/JobDetailScreen';
export default function Job() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <JobDetailScreen key={id} id={id} />;
}
