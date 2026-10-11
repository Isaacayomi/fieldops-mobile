import { useLocalSearchParams } from 'expo-router';
import { SiteDetailsScreen } from '@/features/facilities/SiteDetailsScreen';
export default function SiteRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SiteDetailsScreen key={id} id={id} />;
}
