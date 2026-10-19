import { View } from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { colors as workOrderColors } from '@/shared/theme/tokens';

export function RecordIcon({
  name,
}: {
  name: 'site' | 'calendar' | 'chevron';
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width={20}
        height={20}
        viewBox="0 0 24 24"
        fill="none"
        stroke={workOrderColors.inkSecondary}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {name === 'calendar' ? (
          <>
            <Rect x={4} y={5} width={16} height={16} rx={2} />
            <Path d="M8 3v4m8-4v4M4 10h16" />
          </>
        ) : name === 'site' ? (
          <>
            <Path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z" />
            <Circle cx={12} cy={10} r={2} />
          </>
        ) : (
          <Path d="m9 5 7 7-7 7" />
        )}
      </Svg>
    </View>
  );
}
