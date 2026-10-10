import { View } from 'react-native';
import { colors } from '@/shared/theme/tokens';
export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}
