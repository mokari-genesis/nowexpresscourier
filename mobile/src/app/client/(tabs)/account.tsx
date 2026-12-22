import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useSession } from '@/features/auth/session-provider'
import { useClientProfile, useUpdateClientProfile } from '@/features/client/queries'
import type {
  ClientProfile,
  ClientProfileUpdate,
  DeliveryPreference,
  HomeDeliveryAddress,
} from '@/features/client/types'
import { initialsOf } from '@/shared/format'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, fonts, radius } from '@/shared/theme'
import { Button } from '@/shared/ui/button'
import { FormField, TextField } from '@/shared/ui/form-field'
import { SegmentedControl } from '@/shared/ui/segmented-control'

const deliveryOptions = [
  { value: 'home', label: 'Entrega a domicilio' },
  { value: 'office', label: 'Recoger en Now Express' },
] as const satisfies readonly { value: DeliveryPreference; label: string }[]

type FormErrors = Partial<Record<'name' | 'phone' | 'mainAddress' | 'address', string>>

function validate(form: ClientProfileUpdate): FormErrors {
  const errors: FormErrors = {}
  if (!form.name.trim()) errors.name = 'El nombre es requerido.'
  if (!form.phone.trim()) errors.phone = 'El número de teléfono es requerido.'
  if (form.deliveryPreference === 'home' && !form.homeDelivery.address.trim()) {
    errors.address = 'La dirección de entrega es requerida.'
  }
  if (form.deliveryPreference === 'office' && !form.mainAddress.trim()) {
    errors.mainAddress = 'La dirección es requerida.'
  }
  return errors
}

export default function ClientAccountScreen() {
  const profile = useClientProfile()

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {profile.data ? (
        <AccountForm profile={profile.data} />
      ) : (
        <View style={styles.center}>
          {profile.isError ? (
            <Text style={styles.muted}>{profile.error.message}</Text>
          ) : (
            <ActivityIndicator color={colors.brand} />
          )}
        </View>
      )}
    </SafeAreaView>
  )
}

function AccountForm({ profile }: { profile: ClientProfile }) {
  const { signOut } = useSession()
  const isTablet = useIsTablet()
  const updateProfile = useUpdateClientProfile()
  const [form, setForm] = useState<ClientProfileUpdate>(() => {
    const { clientId: _clientId, email: _email, ...editable } = profile
    return editable
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [saved, setSaved] = useState(false)

  const update = (patch: Partial<ClientProfileUpdate>) => {
    setForm(current => ({ ...current, ...patch }))
    setSaved(false)
  }
  const updateHome = (patch: Partial<HomeDeliveryAddress>) =>
    update({ homeDelivery: { ...form.homeDelivery, ...patch } })

  const save = () => {
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
      return
    }
    updateProfile.mutate(form, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        setSaved(true)
      },
    })
  }

  const confirmSignOut = () =>
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: signOut },
    ])

  const saving = updateProfile.isPending
  const home = form.deliveryPreference === 'home'

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initialsOf(form.name || profile.name)}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.profileName}>{form.name || profile.name}</Text>
            <Text style={styles.profileEmail}>{profile.email}</Text>
          </View>
          <View style={styles.lockerPill}>
            <Text style={styles.lockerLabel}>CASILLERO</Text>
            <Text style={styles.lockerCode}>{profile.clientId}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Datos personales</Text>
        <View style={styles.card}>
          <FormField label="Código de cliente">
            <TextField mono value={profile.clientId} editable={false} />
          </FormField>
          <FormField label="Correo">
            <TextField value={profile.email} editable={false} />
          </FormField>
          <FormField label="Nombre" required error={errors.name}>
            <TextField
              value={form.name}
              onChangeText={name => update({ name })}
              autoComplete="name"
              textContentType="name"
              invalid={!!errors.name}
            />
          </FormField>
          <FormField label="Número de teléfono" required error={errors.phone}>
            <TextField
              value={form.phone}
              onChangeText={phone => update({ phone })}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              invalid={!!errors.phone}
            />
          </FormField>
          <FormField
            label="NIT"
            hint={form.nit.trim() ? undefined : 'Necesario para emitir tus facturas.'}
          >
            <TextField
              value={form.nit}
              onChangeText={nit => update({ nit })}
              autoCapitalize="characters"
              placeholder="Ej. 1234567-8 o CF"
            />
          </FormField>
        </View>

        <Text style={styles.sectionTitle}>Entrega</Text>
        <View style={styles.card}>
          <FormField label="Preferencia de entrega">
            <SegmentedControl
              options={deliveryOptions}
              value={form.deliveryPreference}
              onChange={deliveryPreference => update({ deliveryPreference })}
            />
          </FormField>

          {home ? (
            <>
              <FormField label="Dirección" required error={errors.address}>
                <TextField
                  value={form.homeDelivery.address}
                  onChangeText={address => updateHome({ address })}
                  autoComplete="street-address"
                  invalid={!!errors.address}
                />
              </FormField>
              <FormField label="# Casa / Oficina">
                <TextField
                  value={form.homeDelivery.office}
                  onChangeText={office => updateHome({ office })}
                />
              </FormField>
              <View style={isTablet ? styles.pair : styles.pairStacked}>
                <View style={isTablet && styles.flex}>
                  <FormField label="Ciudad">
                    <TextField
                      value={form.homeDelivery.city}
                      onChangeText={city => updateHome({ city })}
                    />
                  </FormField>
                </View>
                <View style={isTablet && styles.flex}>
                  <FormField label="Departamento">
                    <TextField
                      value={form.homeDelivery.department}
                      onChangeText={department => updateHome({ department })}
                    />
                  </FormField>
                </View>
              </View>
              <FormField label="Teléfono para entrega">
                <TextField
                  value={form.homeDelivery.phone}
                  onChangeText={phone => updateHome({ phone })}
                  keyboardType="phone-pad"
                />
              </FormField>
            </>
          ) : (
            <FormField
              label="Dirección"
              required
              error={errors.mainAddress}
              hint="Recogerás tus paquetes en las oficinas de Now Express."
            >
              <TextField
                value={form.mainAddress}
                onChangeText={mainAddress => update({ mainAddress })}
                autoComplete="street-address"
                invalid={!!errors.mainAddress}
              />
            </FormField>
          )}

          <FormField label="Observaciones" optional>
            <TextField
              multiline
              value={form.notes}
              onChangeText={notes => update({ notes })}
              placeholder="Indicaciones para la entrega"
            />
          </FormField>
        </View>

        {updateProfile.isError && (
          <Text style={styles.error}>{updateProfile.error.message}</Text>
        )}
        {saved && <Text style={styles.saved}>Cambios guardados</Text>}

        <Button
          label={saving ? 'Guardando…' : 'Guardar cambios'}
          loading={saving}
          onPress={save}
        />
        <Button label="Cerrar sesión" variant="secondary" onPress={confirmSignOut} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  muted: { fontSize: 14, color: colors.muted },
  content: { padding: 20, gap: 12, paddingBottom: 32 },
  contentTablet: { padding: 32, maxWidth: 720, width: '100%', alignSelf: 'center' },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 8,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontWeight: '700', fontSize: 17 },
  profileName: { fontSize: 18, fontWeight: '700', color: colors.ink },
  profileEmail: { fontSize: 14, color: colors.muted, marginTop: 2 },
  lockerPill: {
    alignItems: 'center',
    backgroundColor: colors.brandSoft,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  lockerLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.brand,
    letterSpacing: 0.6,
  },
  lockerCode: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand,
    fontFamily: fonts.mono,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink, marginTop: 8 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 16,
  },
  pair: { flexDirection: 'row', gap: 12 },
  pairStacked: { gap: 16 },
  error: { fontSize: 14, color: colors.danger, textAlign: 'center' },
  saved: { fontSize: 14, color: colors.success, textAlign: 'center', fontWeight: '600' },
})
