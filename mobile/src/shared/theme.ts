import { Platform } from 'react-native'

export const colors = {
  brand: '#2563EB',
  brandPressed: '#1D4ED8',
  brandSoft: '#E8F0FD',
  brandFrame: '#8DB8FF',
  highlight: '#EEF4FF',
  navy: '#14284B',
  ink: '#1A2233',
  text: '#141210',
  muted: '#5B6576',
  subtle: '#8A93A3',
  border: '#E3E7EE',
  divider: '#EDF0F4',
  background: '#F0F2F6',
  surface: '#FFFFFF',
  disabled: '#B7C1D0',
  success: '#1F6B3D',
  successSoft: '#E6F2EA',
  warning: '#8A4B00',
  warningSoft: '#FCEFD9',
  neutral: '#44506A',
  neutralSoft: '#ECEFF4',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  label: '#FDFCF9',
  /** Bright accents that stay readable over the live camera image. */
  cameraLabel: '#3B82F6',
  cameraScale: '#F59E0B',
  cameraSuccess: '#22C55E',
} as const

export const fonts = {
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
}

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
} as const

export const tabletMinWidth = 600
