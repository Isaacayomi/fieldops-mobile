export const colors = {
  background: '#F8F7FC',
  surface: '#FFFFFF',
  ink: '#202330',
  inkSecondary: '#606079',
  border: '#DDDCE8',
  controlBorder: '#858397',
  accent: '#262B36',
  accentPressed: '#151922',
  active: '#5434B5',
  success: '#216447',
  warning: '#855600',
  danger: '#A52E36',
  focus: '#5434B5',
  tint: '#EFEBFA',
  pressed: '#F0EDF8',
} as const;
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;
export const radii = {
  control: 12,
  container: 12,
  overlay: 12,
  label: 4,
} as const;
export const typography = {
  title: { fontFamily: 'PlexSemiBold', fontSize: 24, lineHeight: 30 },
  section: {
    fontFamily: 'PlexSemiBold',
    fontSize: 18,
    lineHeight: 26,
  },
  recordTitle: { fontFamily: 'PlexSemiBold', fontSize: 17, lineHeight: 24 },
  body: { fontFamily: 'PlexRegular', fontSize: 16, lineHeight: 24 },
  control: { fontFamily: 'PlexMedium', fontSize: 16, lineHeight: 22 },
  metadata: { fontFamily: 'PlexRegular', fontSize: 14, lineHeight: 20 },
  label: { fontFamily: 'PlexMedium', fontSize: 12, lineHeight: 16 },
} as const;
