import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { colors, radius } from '@/shared/theme'

import type { PackagePhoto } from '../types'

export const MAX_PACKAGE_PHOTOS = 3

export function PhotoThumbnails({
  photos,
  size,
  onPress,
}: {
  photos: PackagePhoto[]
  size?: number
  onPress?: (index: number) => void
}) {
  const shown = photos.slice(0, MAX_PACKAGE_PHOTOS)
  return (
    <View style={styles.row}>
      {shown.map((photo, index) => {
        const thumb = (
          <Image
            source={photo}
            contentFit="cover"
            transition={150}
            style={[
              styles.thumb,
              size ? { width: size, height: size } : styles.thumbFill,
            ]}
          />
        )
        return onPress ? (
          <Pressable
            key={index}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Ver foto ${index + 1} de ${shown.length}`}
            onPress={() => onPress(index)}
            style={({ pressed }) => [!size && styles.fill, pressed && styles.pressed]}
          >
            {thumb}
          </Pressable>
        ) : (
          <View key={index}>{thumb}</View>
        )
      })}
      {!size &&
        Array.from({ length: MAX_PACKAGE_PHOTOS - shown.length }, (_, index) => (
          <View key={`empty-${index}`} style={styles.fill} />
        ))}
    </View>
  )
}

export function PhotoViewer({
  photos,
  initialIndex,
  onClose,
}: {
  photos: PackagePhoto[]
  initialIndex: number
  onClose: () => void
}) {
  const [current, setCurrent] = useState(initialIndex)
  const shown = photos.slice(0, MAX_PACKAGE_PHOTOS)
  const photo = shown[current]
  const step = (delta: number) =>
    setCurrent(value => (value + delta + shown.length) % shown.length)

  return (
    <Modal
      visible
      animationType="fade"
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <SafeAreaView style={styles.viewer}>
        <View style={styles.viewerHeader}>
          <Text style={styles.counter}>
            {current + 1} / {shown.length}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={10}
            onPress={onClose}
            style={styles.close}
          >
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.stage}>
          {photo !== undefined && (
            <Image source={photo} contentFit="contain" style={styles.full} />
          )}
          {shown.length > 1 && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Foto anterior"
                onPress={() => step(-1)}
                style={[styles.arrow, styles.arrowLeft]}
              >
                <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Foto siguiente"
                onPress={() => step(1)}
                style={[styles.arrow, styles.arrowRight]}
              >
                <Ionicons name="chevron-forward" size={28} color="#FFFFFF" />
              </Pressable>
            </>
          )}
        </View>

        {shown.length > 1 && (
          <View style={styles.viewerStrip}>
            {shown.map((item, itemIndex) => (
              <Pressable
                key={itemIndex}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Ver foto ${itemIndex + 1}`}
                onPress={() => setCurrent(itemIndex)}
              >
                <Image
                  source={item}
                  contentFit="cover"
                  style={[
                    styles.stripThumb,
                    itemIndex === current && styles.stripThumbActive,
                  ]}
                />
              </Pressable>
            ))}
          </View>
        )}
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  fill: { flex: 1 },
  pressed: { opacity: 0.8 },
  thumb: {
    borderRadius: radius.md,
    backgroundColor: colors.divider,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbFill: { width: '100%', aspectRatio: 1 },
  viewer: { flex: 1, backgroundColor: '#000000' },
  viewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  counter: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  close: { padding: 4 },
  stage: { flex: 1, justifyContent: 'center' },
  full: { width: '100%', height: '100%' },
  arrow: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowLeft: { left: 12 },
  arrowRight: { right: 12 },
  viewerStrip: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  stripThumb: { width: 56, height: 56, borderRadius: radius.sm, opacity: 0.55 },
  stripThumbActive: { opacity: 1, borderWidth: 2, borderColor: '#FFFFFF' },
})
