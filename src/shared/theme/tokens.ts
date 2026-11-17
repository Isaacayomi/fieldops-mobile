// FieldOps design tokens — Industrial Precision (Cobalt & Steel identity).
// Single source of truth for technician mobile and operations dashboard.

export const colors = {
  // Brand identity primitives
  cobalt: '#1D4ED8',
  cobaltPressed: '#1E40AF',
  cobaltSubtle: '#EFF6FF',
  cobaltBorder: '#BFDBFE',
  steelMist: '#F8F9FA',
  deepNavy: '#0F172A',

  // Surface hierarchy
  background: '#F8F9FA', // Steel Mist canvas
  surface: '#FFFFFF', // Pure White
  surfaceRaised: '#F1F3F5', // Segmented wells, cards, headers

  // Brand action (Technical Cobalt)
  accent: '#1D4ED8',
  accentPressed: '#1E40AF',
  accentSubtle: '#EFF6FF',
  accentBorder: '#BFDBFE',

  // Text
  ink: '#0F172A', // Deep Steel Navy
  inkSecondary: '#475569', // Slate
  inkMuted: '#64748B', // Light Slate

  // Borders and structure
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  controlBorder: '#CBD5E1',

  // Semantic status colors (active / in-progress lifecycle)
  active: '#1D4ED8',
  activeBackground: '#EFF6FF',
  onSite: '#0E7490',
  onSiteBackground: '#E0F2FE',

  // Completion lifecycle
  success: '#047857',
  successBackground: '#ECFDF5',

  // Informational / state colors
  warning: '#B45309',
  warningBackground: '#FFFBEB',
  danger: '#B91C1C',
  dangerBackground: '#FEF2F2',

  // Interactive feedback
  focus: '#1D4ED8',
  pressed: '#F1F5F9',

  // Legacy aliases kept for existing component compatibility
  tint: '#EFF6FF',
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

export const touchTargets = {
  minLogicalUnits: 48,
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
  label: {
    fontFamily: 'PlexMedium',
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.4,
  },
} as const;
