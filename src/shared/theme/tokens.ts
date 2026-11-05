// FieldOps design tokens — Signal operational language for field and desk.
// Primary brand action: #E4572E (Signal Orange)
// Canvas: warm off-white chalk (#FAF8F5)
// Semantic status colors: mapped per lifecycle stage
export const colors = {
  // Surface hierarchy
  background: '#FAF8F5',
  surface: '#FFFFFF',
  surfaceRaised: '#F5F3EF',
  // Brand action (Signal Orange)
  accent: '#E4572E',
  accentPressed: '#C2410C',
  accentSubtle: '#FDEDE7',
  accentBorder: '#F5CFC2',
  // Text
  ink: '#101820',
  inkSecondary: '#52575B',
  inkMuted: '#6B7C87',
  // Borders and structure
  border: '#E4E2DC',
  borderStrong: '#C0C5CA',
  controlBorder: '#9B9490',
  // Semantic status colors (active / in-progress lifecycle)
  active: '#2563EB',
  activeBackground: '#EFF6FF',
  onSite: '#0E7490',
  onSiteBackground: '#E0F2FE',
  // Completion lifecycle
  success: '#1F7A4C',
  successBackground: '#ECFDF5',
  // Informational / state colors
  warning: '#B45309',
  warningBackground: '#FFFBEB',
  danger: '#B3261E',
  dangerBackground: '#FEF2F2',
  // Interactive feedback
  focus: '#E4572E',
  pressed: '#F0ECE4',
  // Legacy aliases kept for existing component compatibility
  tint: '#FDEDE7',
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
  container: 8,
  overlay: 12,
  label: 4,
} as const;

export const typography = {
  title: { fontFamily: 'PlexSemiBold', fontSize: 22, lineHeight: 28 },
  section: {
    fontFamily: 'PlexSemiBold',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
  },
  recordTitle: { fontFamily: 'PlexSemiBold', fontSize: 16, lineHeight: 22 },
  body: { fontFamily: 'PlexRegular', fontSize: 15, lineHeight: 22 },
  control: { fontFamily: 'PlexMedium', fontSize: 15, lineHeight: 20 },
  metadata: { fontFamily: 'PlexRegular', fontSize: 13, lineHeight: 18 },
  label: { fontFamily: 'PlexMedium', fontSize: 11, lineHeight: 14, letterSpacing: 0.4 },
} as const;
