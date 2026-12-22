import { useWindowDimensions } from 'react-native'

import { tabletMinWidth } from '@/shared/theme'

export function useIsTablet() {
  const { width, height } = useWindowDimensions()
  return Math.min(width, height) >= tabletMinWidth
}
