import Svg, { Path, Rect, Circle } from 'react-native-svg';
export function Icon({
  name,
  color,
}: {
  name: 'today' | 'work-orders' | 'notifications' | 'profile';
  color: import('react-native').ColorValue;
}) {
  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.7}
    >
      {name === 'today' ? (
        <>
          <Rect x={4} y={5} width={16} height={16} rx={1} />
          <Path d="M8 3v4 M16 3v4 M4 10h16 M8 14h3 M8 17h6" />
        </>
      ) : name === 'work-orders' ? (
        <>
          <Rect x={5} y={4} width={14} height={18} rx={1} />
          <Path d="M9 3h6v3H9z M8 11h8 M8 15h8 M8 18h5" />
        </>
      ) : name === 'notifications' ? (
        <Path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3 M10 20h4" />
      ) : (
        <>
          <Circle cx={12} cy={7} r={4} />
          <Path d="M4 21v-2a8 8 0 0 1 16 0v2z" />
        </>
      )}
    </Svg>
  );
}
