export const colors = {
  background: '#F5F3ED',
  surface: '#FFFFFF',
  ink: '#20272B',
  inkSecondary: '#56616A',
  border: '#CDD2D4',
  controlBorder: '#78838A',
  accent: '#C94B16',
  accentPressed: '#A83C10',
  active: '#245B82',
  success: '#216447',
  warning: '#855600',
  danger: '#A52E36',
  focus: '#245B82',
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
  control: 8,
  container: 12,
  overlay: 12,
  label: 4,
} as const;
export const typography = {
  title: { fontFamily: 'PlexCondensedSemiBold', fontSize: 24, lineHeight: 30 },
  section: {
    fontFamily: 'PlexCondensedSemiBold',
    fontSize: 20,
    lineHeight: 26,
  },
  recordTitle: { fontFamily: 'PlexSemiBold', fontSize: 17, lineHeight: 24 },
  body: { fontFamily: 'PlexRegular', fontSize: 16, lineHeight: 24 },
  control: { fontFamily: 'PlexMedium', fontSize: 16, lineHeight: 22 },
  metadata: { fontFamily: 'PlexRegular', fontSize: 14, lineHeight: 20 },
  label: { fontFamily: 'PlexMedium', fontSize: 12, lineHeight: 16 },
} as const;
