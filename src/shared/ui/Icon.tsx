import Svg, { Path, Rect, Circle } from 'react-native-svg';

export type IconName =
  | 'today'
  | 'work-orders'
  | 'notifications'
  | 'profile'
  | 'plus'
  | 'sync'
  | 'settings'
  | 'building'
  | 'bolt'
  | 'close';

export function Icon({
  name,
  color,
  size = 22,
}: {
  name: IconName;
  color: import('react-native').ColorValue;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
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
      ) : name === 'profile' ? (
        <>
          <Circle cx={12} cy={7} r={4} />
          <Path d="M4 21v-2a8 8 0 0 1 16 0v2z" />
        </>
      ) : name === 'plus' ? (
        <Path d="M12 5v14 M5 12h14" strokeWidth={2.4} strokeLinecap="round" />
      ) : name === 'sync' ? (
        <>
          <Path d="M21.5 2v6h-6" />
          <Path d="M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.19" />
        </>
      ) : name === 'settings' ? (
        <>
          <Circle cx={12} cy={12} r={3} />
          <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </>
      ) : name === 'building' ? (
        <>
          <Rect x={4} y={2} width={16} height={20} rx={2} />
          <Path d="M9 22v-4h6v4 M8 6h.01 M16 6h.01 M12 6h.01 M8 10h.01 M16 10h.01 M12 10h.01 M8 14h.01 M16 14h.01 M12 14h.01" />
        </>
      ) : name === 'bolt' ? (
        <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      ) : name === 'close' ? (
        <Path d="M18 6L6 18 M6 6l12 12" strokeWidth={2} strokeLinecap="round" />
      ) : null}
    </Svg>
  );
}
