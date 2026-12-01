import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { Text } from '@/shared/ui/Text';
import { colors, spacing } from '@/shared/theme/tokens';

// Raster derivative of assets/brand/fieldops-mark.svg; regenerate with npm run brand:assets.
export function Brand({
  logoSource = require('../../../assets/brand/fieldops-mark.png'),
  iconSize = 56,
  showWordmark = true,
}: {
  logoSource?: ImageSourcePropType;
  iconSize?: number | undefined;
  showWordmark?: boolean | undefined;
}) {
  const asset = logoSource ? Image.resolveAssetSource(logoSource) : null;
  return (
    <View style={styles.brand} accessible accessibilityLabel="FieldOps">
      {asset && (
        <Image
          source={logoSource!}
          resizeMode="contain"
          style={{ width: iconSize, aspectRatio: asset.width / asset.height }}
          accessible={false}
        />
      )}
      {showWordmark && (
        <Text variant="title" style={styles.wordmark}>
          FieldOps
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: spacing.xs },
  wordmark: {
    color: colors.ink,
    textAlign: 'center',
    fontSize: 32,
    lineHeight: 40,
  },
});
