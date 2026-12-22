import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type ViewStyle,
} from 'react-native'

import { colors, radius } from '@/shared/theme'

type Variant = 'primary' | 'secondary' | 'ghost' | 'inverse'

interface ButtonProps {
  label: string
  onPress: () => void
  variant?: Variant
  disabled?: boolean
  loading?: boolean
  style?: ViewStyle
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const inactive = disabled || loading
  const palette = variants[variant]

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: palette.background, borderColor: palette.border },
        pressed && { backgroundColor: palette.pressed },
        disabled && variant === 'primary' && { backgroundColor: colors.disabled },
        style,
      ]}
    >
      {loading && <ActivityIndicator color={palette.text} />}
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </Pressable>
  )
}

const variants: Record<
  Variant,
  { background: string; pressed: string; text: string; border: string }
> = {
  primary: {
    background: colors.brand,
    pressed: colors.brandPressed,
    text: '#FFFFFF',
    border: 'transparent',
  },
  secondary: {
    background: colors.surface,
    pressed: colors.neutralSoft,
    text: colors.ink,
    border: colors.border,
  },
  ghost: {
    background: 'transparent',
    pressed: colors.brandSoft,
    text: colors.brand,
    border: 'transparent',
  },
  inverse: {
    background: 'rgba(255,255,255,0.14)',
    pressed: 'rgba(255,255,255,0.24)',
    text: '#FFFFFF',
    border: 'rgba(255,255,255,0.3)',
  },
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: 20,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
})
