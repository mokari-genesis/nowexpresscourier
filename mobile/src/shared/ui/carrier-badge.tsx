import { StyleSheet, Text, View } from 'react-native'

import { carrierColors } from '@/features/packages/carrier'
import type { Carrier } from '@/features/packages/types'

export function CarrierBadge({ carrier }: { carrier: Carrier }) {
  const palette = carrierColors[carrier]
  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <Text style={[styles.label, { color: palette.text }]}>{carrier}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
})
