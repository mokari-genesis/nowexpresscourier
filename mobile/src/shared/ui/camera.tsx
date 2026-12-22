import type { PermissionResponse } from 'expo-camera'
import { router } from 'expo-router'
import { useEffect, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  type DimensionValue,
} from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withDelay,
  withTiming,
} from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'

import { colors, radius } from '@/shared/theme'
import { Button } from '@/shared/ui/button'

export function CameraPermissionPrompt({
  permission,
  requestPermission,
  body,
  children,
}: {
  permission: PermissionResponse
  requestPermission: () => void
  body: string
  /** Extra actions shown under the permission button. */
  children?: ReactNode
}) {
  return (
    <SafeAreaView style={styles.permission}>
      <Text style={styles.permissionTitle}>Necesitamos acceso a la cámara</Text>
      <Text style={styles.permissionBody}>{body}</Text>
      <Button
        label={permission.canAskAgain ? 'Permitir cámara' : 'Abrir configuración'}
        onPress={permission.canAskAgain ? requestPermission : Linking.openSettings}
      />
      {children}
      <Button label="Volver" variant="ghost" onPress={() => router.back()} />
    </SafeAreaView>
  )
}

const CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const

export function ViewfinderFrame({
  active,
  width,
  maxWidth,
  aspectRatio,
  color = '#FFFFFF',
  success = false,
  successMessage,
  introMessage,
}: {
  active: boolean
  width: DimensionValue
  maxWidth?: number
  aspectRatio: number
  /** Corner color for the current capture step. */
  color?: string
  /** Turns the frame green and flashes it, e.g. when a barcode is decoded. */
  success?: boolean
  /** Shown in the frame for a moment after the success check fades out. */
  successMessage?: string
  /** Shown in the frame for a moment when it appears, after the step transition badge. */
  introMessage?: string
}) {
  const flash = useSharedValue(0)
  const pop = useSharedValue(1)
  const check = useSharedValue(0)
  const message = useSharedValue(0)

  useEffect(() => {
    if (!success) {
      flash.set(withTiming(0, { duration: 150 }))
      check.set(0)
      message.set(0)
      return
    }
    flash.set(
      withSequence(withTiming(0.3, { duration: 120 }), withTiming(0, { duration: 500 }))
    )
    // The check fades out so it doesn't hide the label the operator still has to frame.
    check.set(
      withSequence(
        withTiming(1, { duration: 150 }),
        withDelay(250, withTiming(0, { duration: 200 }))
      )
    )
    message.set(
      withSequence(
        withDelay(600, withTiming(1, { duration: 150 })),
        withDelay(1000, withTiming(0, { duration: 250 }))
      )
    )
    pop.set(
      withSequence(
        withTiming(1.06, { duration: 120 }),
        withSpring(1, { damping: 8, stiffness: 180 })
      )
    )
  }, [success, flash, pop, check, message])

  useEffect(() => {
    if (!introMessage) return
    message.set(
      withSequence(
        withDelay(1200, withTiming(1, { duration: 150 })),
        withDelay(1000, withTiming(0, { duration: 250 }))
      )
    )
  }, [introMessage, message])

  const fillStyle = useAnimatedStyle(() => ({ opacity: flash.get() }))
  const frameStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }))
  const checkStyle = useAnimatedStyle(() => ({
    opacity: Math.min(check.get(), 1),
    transform: [{ scale: 0.6 + 0.4 * check.get() }],
  }))
  const messageStyle = useAnimatedStyle(() => ({ opacity: message.get() }))
  const cornerColor = success ? colors.cameraSuccess : color

  return (
    <Animated.View
      style={[{ width, maxWidth, aspectRatio }, frameStyle]}
      pointerEvents="none"
    >
      <Animated.View style={[styles.frameFill, fillStyle]} />
      {CORNERS.map(corner => (
        <View
          key={corner}
          style={[
            styles.corner,
            cornerStyles[corner],
            { borderColor: cornerColor, opacity: active ? 0.5 : 1 },
          ]}
        />
      ))}
      <Animated.View style={[styles.frameCheck, checkStyle]}>
        <Text style={styles.frameCheckText}>✓</Text>
      </Animated.View>
      {(success ? successMessage : introMessage) && (
        <Animated.View style={[styles.frameMessage, messageStyle]}>
          <Text style={styles.frameMessageText}>
            {success ? successMessage : introMessage}
          </Text>
        </Animated.View>
      )}
    </Animated.View>
  )
}

/**
 * Briefly announces the capture step whenever `label` changes: a soft wash of the step
 * color over the camera and a badge that fades out on its own.
 */
export function StepTransition({ label, color }: { label: string; color: string }) {
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.set(0)
    progress.set(
      withSequence(
        withTiming(1, { duration: 220 }),
        withDelay(650, withTiming(0, { duration: 350 }))
      )
    )
  }, [label, progress])

  const washStyle = useAnimatedStyle(() => ({ opacity: progress.get() * 0.18 }))
  const badgeStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [
      { translateY: (1 - progress.get()) * 12 },
      { scale: 0.94 + 0.06 * progress.get() },
    ],
  }))

  return (
    <View style={styles.transition} pointerEvents="none">
      <Animated.View
        style={[styles.transitionWash, { backgroundColor: color }, washStyle]}
      />
      <Animated.View
        style={[styles.transitionBadge, { backgroundColor: color }, badgeStyle]}
      >
        <Text style={styles.transitionText}>{label}</Text>
      </Animated.View>
    </View>
  )
}

export function ShutterButton({
  onPress,
  disabled,
  accessibilityLabel,
  caption,
  color,
}: {
  onPress: () => void
  disabled: boolean
  accessibilityLabel: string
  caption: string
  /** Accent for the current capture step; plain white when omitted. */
  color?: string
}) {
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.shutter,
          color && { borderColor: color },
          { opacity: disabled ? 0.4 : 1 },
          pressed && { transform: [{ scale: 0.94 }] },
        ]}
      >
        <View style={styles.shutterInner} />
      </Pressable>
      <Text
        style={[
          styles.caption,
          color && [styles.captionAccent, { backgroundColor: color }],
        ]}
      >
        {caption}
      </Text>
    </>
  )
}

export function ReadingCard({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.readingCard}>
      <ActivityIndicator color="#FFFFFF" />
      <View>
        <Text style={styles.readingTitle}>{title}</Text>
        <Text style={styles.readingBody}>{body}</Text>
      </View>
    </View>
  )
}

export function CaptureSteps({
  steps,
  current,
  accents,
}: {
  steps: readonly string[]
  current: number
  /** One color per step, used for the active step. */
  accents?: readonly string[]
}) {
  return (
    <View
      accessibilityLabel={`Paso ${current + 1} de ${steps.length}: ${steps[current]}`}
      style={styles.steps}
    >
      {steps.map((step, index) => {
        const done = index < current
        const active = index === current
        const accent = accents?.[index]
        return (
          <View
            key={step}
            style={[
              styles.step,
              active && accent && [styles.stepActive, { backgroundColor: accent }],
            ]}
          >
            <View
              style={[
                styles.stepDot,
                done && styles.stepDotDone,
                active && styles.stepDotActive,
              ]}
            >
              <Text
                style={[
                  styles.stepDotText,
                  active && styles.stepDotTextActive,
                  active && accent && { color: accent },
                ]}
              >
                {done ? '✓' : index + 1}
              </Text>
            </View>
            <Text style={[styles.stepLabel, (done || active) && styles.stepLabelActive]}>
              {step}
            </Text>
          </View>
        )
      })}
    </View>
  )
}

export function CameraHint({ children, color }: { children: string; color?: string }) {
  return (
    <Text style={[styles.hint, color && [styles.hintAccent, { backgroundColor: color }]]}>
      {children}
    </Text>
  )
}

export function CloseCameraButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cerrar"
      onPress={() => router.back()}
      style={styles.roundButton}
      hitSlop={8}
    >
      <Text style={styles.roundButtonText}>✕</Text>
    </Pressable>
  )
}

export const cameraOverlay = StyleSheet.create({
  pill: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pillText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
})

const CORNER_SIZE = 40
const CORNER_WIDTH = 6

const cornerStyles = StyleSheet.create({
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
  },
})

const styles = StyleSheet.create({
  permission: {
    flex: 1,
    backgroundColor: colors.navy,
    padding: 28,
    justifyContent: 'center',
    gap: 14,
  },
  permissionTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  permissionBody: { color: 'rgba(255,255,255,0.85)', fontSize: 16, lineHeight: 22 },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderRadius: 4,
  },
  shutter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF' },
  caption: { color: 'rgba(255,255,255,0.8)', fontSize: 12, letterSpacing: 1 },
  captionAccent: {
    color: '#FFFFFF',
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  frameFill: {
    position: 'absolute',
    inset: 0,
    backgroundColor: colors.cameraSuccess,
    borderRadius: 6,
  },
  frameCheck: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -36,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.cameraSuccess,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameMessage: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 12,
    right: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameMessageText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    overflow: 'hidden',
  },
  frameCheckText: { color: '#FFFFFF', fontSize: 40, fontWeight: '800' },
  readingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(20,40,75,0.88)',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: radius.lg,
  },
  readingTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  readingBody: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  hint: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  hintAccent: { fontWeight: '700' },
  transition: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transitionWash: { position: 'absolute', inset: 0 },
  transitionBadge: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  transitionText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundButtonText: { color: '#FFFFFF', fontSize: 18 },
  steps: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 999,
    padding: 4,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepActive: { paddingHorizontal: 12 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  stepDotDone: {
    backgroundColor: colors.cameraSuccess,
    borderColor: colors.cameraSuccess,
  },
  stepDotText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  stepDotTextActive: { color: colors.ink },
  stepLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '600' },
  stepLabelActive: { color: '#FFFFFF' },
})
