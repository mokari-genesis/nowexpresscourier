import type { ReactNode } from 'react'
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'

import { colors, fonts, radius } from '@/shared/theme'

interface FormFieldProps {
  label: string
  required?: boolean
  optional?: boolean
  error?: string | null
  hint?: string
  children: ReactNode
}

export function FormField({
  label,
  required,
  optional,
  error,
  hint,
  children,
}: FormFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
        {optional && <Text style={styles.optional}> (opcional)</Text>}
      </Text>
      {children}
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  )
}

interface TextFieldProps extends TextInputProps {
  invalid?: boolean
  mono?: boolean
}

export function TextField({
  invalid,
  mono,
  editable = true,
  style,
  ...props
}: TextFieldProps) {
  return (
    <TextInput
      placeholderTextColor={colors.subtle}
      editable={editable}
      style={[
        styles.input,
        props.multiline && styles.multiline,
        mono && styles.mono,
        !editable && styles.readOnly,
        invalid && styles.invalid,
        style,
      ]}
      {...props}
    />
  )
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  required: { color: colors.danger },
  optional: { fontWeight: '400', color: colors.subtle },
  error: { fontSize: 13, color: colors.danger },
  hint: { fontSize: 13, color: colors.muted },
  input: {
    minHeight: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  multiline: { minHeight: 88, paddingTop: 12, textAlignVertical: 'top' },
  mono: { fontFamily: fonts.mono, fontSize: 15 },
  readOnly: { backgroundColor: colors.neutralSoft, color: colors.muted },
  invalid: { borderColor: colors.danger },
})
