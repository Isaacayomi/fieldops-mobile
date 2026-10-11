import { useLocalSearchParams } from 'expo-router';
import { AssetDetailsScreen } from '@/features/facilities/AssetDetailsScreen';
export default function AssetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AssetDetailsScreen key={id} id={id} />;
}
