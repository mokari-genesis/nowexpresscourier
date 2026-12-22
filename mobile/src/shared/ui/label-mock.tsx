import { StyleSheet, Text, View } from 'react-native'

import type { LabelExtraction } from '@/features/packages/types'
import { colors, fonts } from '@/shared/theme'

const BAR_WIDTHS = [
  2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 2, 3, 1, 1, 2,
  1,
]

export function LabelMock({ extraction }: { extraction: LabelExtraction }) {
  return (
    <View style={styles.label}>
      <View style={styles.header}>
        <Text style={styles.carrier}>{extraction.carrierLabel}</Text>
        <Text style={styles.weight}>{extraction.fields.weight} LB</Text>
      </View>
      <Text style={styles.shipTo}>SHIP TO:</Text>
      <Text style={styles.name}>{extraction.labelName}</Text>
      <Text style={styles.locker}>{extraction.fields.locker}</Text>
      <Text style={styles.address}>C/O PRIME NOW EXPRESS · MIAMI, FL</Text>
      <View style={styles.barcode}>
        {BAR_WIDTHS.map((width, index) => (
          <View
            key={index}
            style={{
              width,
              marginRight: index % 3 === 0 ? 2 : 1,
              backgroundColor: colors.text,
            }}
          />
        ))}
      </View>
      <Text style={styles.tracking}>{extraction.fields.tracking}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  label: {
    backgroundColor: colors.label,
    borderRadius: 6,
    padding: 16,
    gap: 4,
    borderWidth: 1,
    borderColor: '#E7E1D6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: colors.text,
    paddingBottom: 6,
    marginBottom: 6,
  },
  carrier: { fontSize: 12, fontWeight: '800', color: colors.text },
  weight: { fontSize: 12, fontWeight: '800', color: colors.text },
  shipTo: { fontSize: 10, fontWeight: '700', color: colors.muted },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  locker: { fontSize: 20, fontWeight: '800', color: colors.text, fontFamily: fonts.mono },
  address: { fontSize: 10, color: colors.muted },
  barcode: { flexDirection: 'row', height: 40, marginTop: 8 },
  tracking: {
    fontSize: 11,
    fontFamily: fonts.mono,
    color: colors.text,
    letterSpacing: 1,
  },
})
