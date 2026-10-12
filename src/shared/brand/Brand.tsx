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
}: {
  logoSource?: ImageSourcePropType;
}) {
  const asset = logoSource ? Image.resolveAssetSource(logoSource) : null;
  return (
    <View
      style={styles.brand}
      accessible
      accessibilityLabel="FieldOps. Field operations, simplified."
    >
      {asset && (
        <Image
          source={logoSource!}
          resizeMode="contain"
          style={{ width: 56, aspectRatio: asset.width / asset.height }}
          accessible={false}
        />
      )}
      <Text variant="title" style={styles.wordmark}>
        FieldOps
      </Text>
      <Text style={styles.tagline}>Field operations, simplified.</Text>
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
  tagline: { color: colors.ink, textAlign: 'center' },
});
