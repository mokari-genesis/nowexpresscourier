import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useState } from 'react'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useCreatePreAlert } from '@/features/client/queries'
import type { AttachedFile } from '@/features/client/types'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, radius } from '@/shared/theme'
import { AttachmentField } from '@/shared/ui/attachment-field'
import { Button } from '@/shared/ui/button'
import { FormField, TextField } from '@/shared/ui/form-field'

interface PreAlertForm {
  tracking: string
  price: string
  description: string
  invoice: AttachedFile | null
  paymentProof: AttachedFile | null
}

type FormErrors = Partial<Record<'tracking' | 'price' | 'description', string>>

const emptyForm: PreAlertForm = {
  tracking: '',
  price: '',
  description: '',
  invoice: null,
  paymentProof: null,
}

const parsePrice = (value: string) => Number(value.trim().replace(',', '.') || '0')

function validate(form: PreAlertForm): FormErrors {
  const errors: FormErrors = {}
  if (!form.tracking.trim()) errors.tracking = 'El nro. de tracking es requerido.'
  else if (form.tracking.trim().length < 8)
    errors.tracking = 'Revisa el nro. de tracking.'
  const price = parsePrice(form.price)
  if (!Number.isFinite(price) || price < 0) errors.price = 'Ingresa un precio válido.'
  if (!form.description.trim()) errors.description = 'La descripción es requerida.'
  return errors
}

export default function PreAlertScreen() {
  const isTablet = useIsTablet()
  const createPreAlert = useCreatePreAlert()
  const [form, setForm] = useState<PreAlertForm>(emptyForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)

  const update = (patch: Partial<PreAlertForm>) => {
    setForm(current => ({ ...current, ...patch }))
    setSubmitError(null)
    const touched = Object.keys(patch) as (keyof FormErrors)[]
    if (touched.some(key => errors[key])) {
      setErrors(current => {
        const next = { ...current }
        touched.forEach(key => delete next[key])
        return next
      })
    }
  }

  const submit = () => {
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
      return
    }
    createPreAlert.mutate(
      {
        tracking: form.tracking,
        priceQ: parsePrice(form.price),
        description: form.description,
        invoice: form.invoice,
        paymentProof: form.paymentProof,
      },
      {
        onSuccess: created => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          setForm(emptyForm)
          setErrors({})
          Alert.alert(
            'Paquete pre-alertado',
            `Te avisaremos cuando ${created.tracking} llegue a nuestra bodega en Miami.`,
            [
              { text: 'Pre-alertar otro', style: 'cancel' },
              {
                text: 'Ver paquete',
                onPress: () =>
                  router.push({
                    pathname: '/client/package/[id]',
                    params: { id: created.id },
                  }),
              },
            ]
          )
        },
        onError: error =>
          setSubmitError(error instanceof Error ? error.message : 'Error guardando.'),
      }
    )
  }

  const saving = createPreAlert.isPending

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <Text style={styles.title}>Pre-alertar paquete</Text>
            <Text style={styles.subtitle}>
              Avísanos de tu compra para recibirla más rápido en Miami. Adjunta la factura
              para agilizar el desaduanaje.
            </Text>
          </View>

          <View style={styles.card}>
            <FormField label="Nro. Tracking" required error={errors.tracking}>
              <TextField
                mono
                value={form.tracking}
                onChangeText={tracking => update({ tracking })}
                placeholder="Ej. 1Z999AA10123456784"
                autoCapitalize="characters"
                autoCorrect={false}
                invalid={!!errors.tracking}
                editable={!saving}
              />
            </FormField>

            <FormField
              label="Precio (Q)"
              error={errors.price}
              hint="Valor de la compra según tu factura."
            >
              <TextField
                value={form.price}
                onChangeText={price => update({ price })}
                placeholder="0.00"
                keyboardType="decimal-pad"
                invalid={!!errors.price}
                editable={!saving}
              />
            </FormField>

            <FormField label="Descripción" required error={errors.description}>
              <TextField
                value={form.description}
                onChangeText={description => update({ description })}
                placeholder="Ej. Zapatos deportivos"
                invalid={!!errors.description}
                editable={!saving}
              />
            </FormField>
          </View>

          <View style={styles.card}>
            <AttachmentField
              label="Adjuntar factura"
              file={form.invoice}
              onChange={invoice => update({ invoice })}
              busy={saving}
            />
            <AttachmentField
              label="Adjuntar comprobante de pago"
              file={form.paymentProof}
              onChange={paymentProof => update({ paymentProof })}
              busy={saving}
            />
            <Text style={styles.hint}>Imágenes o PDF de hasta 5 MB.</Text>
          </View>

          {submitError && <Text style={styles.error}>{submitError}</Text>}

          <Button
            label={saving ? 'Guardando…' : 'Guardar pre-alerta'}
            loading={saving}
            onPress={submit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  contentTablet: { padding: 32, maxWidth: 720, width: '100%', alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 6, lineHeight: 21 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 16,
  },
  hint: { fontSize: 13, color: colors.muted },
  error: { fontSize: 14, color: colors.danger, textAlign: 'center' },
})
