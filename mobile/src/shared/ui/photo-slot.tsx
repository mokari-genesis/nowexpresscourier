import { Image } from 'expo-image'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import type { CapturedPhoto } from '@/features/packages/types'
import { formatClockWithPeriod } from '@/shared/format'
import { colors, radius } from '@/shared/theme'

interface PhotoSlotProps {
  photo: CapturedPhoto | null
  emptyLabel: string
  title: string
  detail?: string
  onPress: () => void
  disabled?: boolean
  required?: boolean
}

export function PhotoSlot({
  photo,
  emptyLabel,
  title,
  detail,
  onPress,
  disabled,
  required,
}: PhotoSlotProps) {
  if (!photo) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.empty,
          required && styles.emptyRequired,
          pressed && styles.emptyPressed,
        ]}
      >
        <View style={styles.cameraIcon}>
          <View style={styles.cameraLens} />
        </View>
        <Text style={[styles.emptyLabel, required && { color: colors.warning }]}>
          {emptyLabel}
        </Text>
      </Pressable>
    )
  }

  return (
    <View style={styles.filled}>
      {photo.uri ? (
        <Image source={{ uri: photo.uri }} style={styles.thumb} contentFit="cover" />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Text style={styles.thumbPlaceholderText}>Sin imagen</Text>
        </View>
      )}
      <View style={styles.flex}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>
          {detail ?? `Tomada a las ${formatClockWithPeriod(new Date(photo.takenAt))}`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Retomar ${title.toLowerCase()}`}
        onPress={onPress}
        disabled={disabled}
        hitSlop={8}
      >
        <Text style={styles.retake}>Retomar</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.disabled,
    backgroundColor: colors.background,
  },
  emptyRequired: { borderColor: '#E3B66B', backgroundColor: colors.warningSoft },
  emptyPressed: { opacity: 0.7 },
  emptyLabel: { fontSize: 15, fontWeight: '600', color: colors.neutral },
  cameraIcon: {
    width: 26,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.neutral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLens: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.neutral,
  },
  filled: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 56, height: 56, borderRadius: radius.sm },
  thumbPlaceholder: {
    backgroundColor: colors.neutralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbPlaceholderText: { fontSize: 10, color: colors.muted, textAlign: 'center' },
  title: { fontSize: 15, fontWeight: '600', color: colors.ink },
  detail: { fontSize: 13, color: colors.muted, marginTop: 2 },
  retake: { fontSize: 15, fontWeight: '600', color: colors.brand },
})
