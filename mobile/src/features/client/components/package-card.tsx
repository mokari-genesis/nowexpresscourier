import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { formatShortDate } from '@/shared/format'
import { colors, fonts, radius } from '@/shared/theme'
import { Chip } from '@/shared/ui/chip'

import {
  amountDueQ,
  formatPounds,
  formatQuetzales,
  hasCompleteDocuments,
  isDelivered,
  statusColors,
} from '../package-helpers'
import type { ClientPackage } from '../types'
import { PhotoThumbnails } from './package-photos'

export function PackageCard({ item }: { item: ClientPackage }) {
  const status = statusColors[item.status]
  const documentsComplete = hasCompleteDocuments(item)
  const date = item.deliveredAt ?? item.receivedAt ?? item.createdAt
  const dateLabel = item.deliveredAt
    ? 'Entregado'
    : item.receivedAt
      ? 'Ingresó'
      : 'Pre-alertado'

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: '/client/package/[id]', params: { id: item.id } })
      }
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text numberOfLines={1} style={styles.description}>
            {item.description}
          </Text>
          <Text numberOfLines={1} style={styles.tracking}>
            {item.tracking}
          </Text>
        </View>
        <Chip label={item.status} background={status.background} color={status.color} />
      </View>

      <View style={styles.meta}>
        <Meta label="Peso" value={formatPounds(item.weightLb)} />
        <Meta label={dateLabel} value={formatShortDate(new Date(date))} />
        <Meta
          label="Total"
          value={item.weightLb ? formatQuetzales(amountDueQ(item)) : '—'}
        />
      </View>

      {item.photos.length > 0 && <PhotoThumbnails photos={item.photos} size={56} />}

      {!isDelivered(item) && (
        <View style={styles.footer}>
          <Ionicons
            name={documentsComplete ? 'checkmark-circle' : 'alert-circle'}
            size={16}
            color={documentsComplete ? colors.success : colors.warning}
          />
          <Text
            style={[
              styles.documents,
              { color: documentsComplete ? colors.success : colors.warning },
            ]}
          >
            {documentsComplete ? 'Documentación completa' : 'Faltan documentos'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
        </View>
      )}
    </Pressable>
  )
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 14,
  },
  pressed: { opacity: 0.85 },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  description: { fontSize: 16, fontWeight: '600', color: colors.ink },
  tracking: { fontFamily: fonts.mono, fontSize: 13, color: colors.neutral, marginTop: 3 },
  meta: { flexDirection: 'row', gap: 12 },
  metaItem: { flex: 1 },
  metaLabel: { fontSize: 12, color: colors.muted },
  metaValue: { fontSize: 15, fontWeight: '600', color: colors.ink, marginTop: 2 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 12,
  },
  documents: { flex: 1, fontSize: 13, fontWeight: '600' },
})
