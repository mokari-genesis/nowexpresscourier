import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { Redirect, router, Stack } from 'expo-router'
import type { ReactNode } from 'react'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useIntake, type IntakeDraft } from '@/features/intake/intake-provider'
import {
  carrierStatus,
  detectableFieldCount,
  detectCarrier,
  detectedCount,
  fieldDefinitions,
  fieldStatus,
  toneColors,
  validateFields,
  type FieldDefinition,
  type FieldStatus,
} from '@/features/intake/review-fields'
import type { BarcodeRead } from '@/features/packages/barcode'
import { carrierNames, carrierOptions } from '@/features/packages/carrier'
import { useManifests, useRegisterPackage } from '@/features/packages/queries'
import { formatClockWithPeriod } from '@/shared/format'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, fonts, radius } from '@/shared/theme'
import { Button } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'
import { LabelMock } from '@/shared/ui/label-mock'
import { PhotoSlot } from '@/shared/ui/photo-slot'

export default function ReviewScreen() {
  const { draft } = useIntake()
  if (!draft) return <Redirect href="/" />
  return <ReviewForm draft={draft} />
}

function ReviewForm({ draft }: { draft: IntakeDraft }) {
  const { manifestId, setDraft, updateDraft, updateDraftFields, setLastRegistered } =
    useIntake()
  const manifest = useManifests().data?.find(m => m.id === manifestId)
  const register = useRegisterPackage()
  const isTablet = useIsTablet()
  const { extraction, barcode, fields: values, scale, contentsPhoto } = draft

  const detectedCarrier = detectCarrier(values.tracking, extraction, barcode)
  const carrier = draft.carrier ?? detectedCarrier.carrier
  const validationError = validateFields(values, scale)
  const sending = register.isPending

  const openCustomerSearch = (field: FieldDefinition) => {
    if (sending) return
    router.push({ pathname: '/customer-search', params: { field: field.key } })
  }

  const openCapture = (kind: 'scale' | 'contents') => {
    if (sending) return
    router.push({ pathname: '/capture', params: { kind } })
  }

  const switchTracking = (alternate: BarcodeRead) => {
    updateDraft({
      barcode: alternate,
      carrier: null,
      barcodeAlternates: [
        ...(barcode ? [barcode] : []),
        ...draft.barcodeAlternates.filter(read => read !== alternate),
      ],
    })
    updateDraftFields({ tracking: alternate.tracking })
    Haptics.selectionAsync()
  }

  const retake = () => {
    setDraft(null)
    router.replace('/scan')
  }

  const confirm = () => {
    if (validationError || sending) return
    register.mutate(
      {
        manifestId,
        carrier,
        fields: values,
        labelPhotoUri: draft.photoUri,
        scalePhotoUri: scale?.uri ?? null,
        contentsPhotoUri: contentsPhoto?.uri ?? null,
      },
      {
        onSuccess: result => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          setLastRegistered(result)
          setDraft(null)
          router.replace('/success')
        },
        onError: error => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
          Alert.alert('No se pudo registrar', error.message)
        },
      }
    )
  }

  const statusLine = extraction
    ? `Detectados ${detectedCount(extraction)} de ${detectableFieldCount} campos`
    : barcode
      ? 'Tracking del código de barras'
      : 'Captura manual'

  const labelPhoto = (
    <View style={[styles.card, isTablet && styles.photoCardTablet]}>
      <View style={[styles.photoFrame, isTablet && styles.photoFrameTablet]}>
        {draft.photoUri ? (
          <Image
            source={{ uri: draft.photoUri }}
            style={styles.photo}
            contentFit="cover"
          />
        ) : extraction ? (
          <View style={styles.labelWrap}>
            <LabelMock extraction={extraction} />
          </View>
        ) : (
          <View style={styles.noPhoto}>
            <Text style={styles.noPhotoText}>Sin foto</Text>
          </View>
        )}
      </View>
      <View style={styles.photoMeta}>
        <Text style={styles.photoTitle}>Foto de la etiqueta</Text>
        <Text style={styles.photoSubtitle}>
          Tomada a las {formatClockWithPeriod(new Date(draft.photoTakenAt))}
        </Text>
        <Text
          style={[
            styles.statusLine,
            { color: extraction || barcode ? colors.success : colors.neutral },
          ]}
        >
          {statusLine}
        </Text>
      </View>
    </View>
  )

  const renderInput = (field: FieldDefinition) => {
    if (field.input === 'customer') {
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${field.label}: ${values[field.key] || 'sin seleccionar'}`}
          accessibilityHint="Abre la búsqueda de clientes"
          onPress={() => openCustomerSearch(field)}
          style={({ pressed }) => [styles.selector, pressed && styles.selectorPressed]}
        >
          <Text
            style={[
              styles.input,
              field.mono && styles.mono,
              !values[field.key] && { color: colors.subtle },
            ]}
            numberOfLines={1}
          >
            {values[field.key] || field.placeholder}
          </Text>
          <Text style={styles.searchIcon}>⌕</Text>
        </Pressable>
      )
    }

    const isWeight = field.key === 'weight'
    const editable = !sending && (!isWeight || !!scale)
    return (
      <View style={styles.inputRow}>
        <TextInput
          value={values[field.key]}
          onChangeText={text => updateDraftFields({ [field.key]: text })}
          placeholder={
            isWeight && !scale ? 'Toma la foto de la báscula' : field.placeholder
          }
          placeholderTextColor={colors.subtle}
          keyboardType={field.keyboard}
          autoCapitalize={field.autoCapitalize}
          autoCorrect={field.multiline}
          multiline={field.multiline}
          editable={editable}
          style={[
            styles.input,
            field.mono && styles.mono,
            field.multiline && styles.multiline,
          ]}
        />
        {field.suffix && <Text style={styles.suffix}>{field.suffix}</Text>}
      </View>
    )
  }

  const rows: ReactNode[] = []
  for (const field of fieldDefinitions) {
    rows.push(
      <FieldRow
        key={field.key}
        label={field.optional ? `${field.label} (opcional)` : field.label}
        status={fieldStatus(field.key, values, extraction, scale, barcode)}
        divider={rows.length > 0}
      >
        {renderInput(field)}
        {field.key === 'tracking' &&
          draft.barcodeAlternates.map(alternate => (
            <View key={alternate.tracking} style={styles.alternate}>
              <View style={styles.alternateText}>
                <Text style={styles.alternateLabel}>
                  También en la etiqueta · {alternate.carrier}
                </Text>
                <Text style={styles.alternateTracking} numberOfLines={1}>
                  {alternate.tracking}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Usar tracking ${alternate.carrier} ${alternate.tracking}`}
                onPress={() => switchTracking(alternate)}
                disabled={sending}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.alternateButton,
                  pressed && styles.selectorPressed,
                ]}
              >
                <Text style={styles.alternateButtonText}>Usar</Text>
              </Pressable>
            </View>
          ))}
        {field.key === 'weight' && (
          <PhotoSlot
            photo={scale}
            title="Foto de la báscula"
            emptyLabel="Tomar foto de la báscula"
            detail={
              scale
                ? `${scale.readWeightLb ? `Leído: ${scale.readWeightLb} lb` : 'Sin lectura'} · ${formatClockWithPeriod(new Date(scale.takenAt))}`
                : undefined
            }
            onPress={() => openCapture('scale')}
            disabled={sending}
            required
          />
        )}
      </FieldRow>
    )
    if (field.key === 'tracking') {
      rows.push(
        <FieldRow
          key="carrier"
          label="Transportista"
          status={carrierStatus(draft.carrier, detectedCarrier, values.tracking)}
          divider
        >
          <View style={styles.carrierOptions}>
            {carrierOptions.map(option => {
              const selected = option === carrier
              return (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() =>
                    updateDraft({
                      carrier: option === detectedCarrier.carrier ? null : option,
                    })
                  }
                  disabled={sending}
                  style={({ pressed }) => [
                    styles.carrierOption,
                    selected && styles.carrierOptionSelected,
                    pressed && !selected && styles.selectorPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.carrierOptionText,
                      selected && styles.carrierOptionTextSelected,
                    ]}
                  >
                    {carrierNames[option]}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </FieldRow>
      )
    }
    if (field.key === 'description') {
      rows.push(
        <FieldRow
          key="contents-photo"
          label="Foto del contenido (opcional)"
          status={
            contentsPhoto
              ? { chip: 'Tomada', tone: 'success', help: null, helpTone: 'neutral' }
              : { chip: 'Opcional', tone: 'neutral', help: null, helpTone: 'neutral' }
          }
          divider
        >
          <PhotoSlot
            photo={contentsPhoto}
            title="Foto del contenido"
            emptyLabel="Tomar foto del contenido"
            onPress={() => openCapture('contents')}
            disabled={sending}
          />
        </FieldRow>
      )
    }
  }

  const form = (
    <View style={styles.formColumn}>
      <Text style={styles.sectionLabel}>DATOS DEL PAQUETE</Text>
      <View style={styles.card}>{rows}</View>
    </View>
  )

  return (
    <>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable accessibilityRole="button" onPress={retake} hitSlop={12}>
              <Text style={styles.headerAction}>
                {draft.photoUri || extraction ? 'Retomar' : 'Tomar foto'}
              </Text>
            </Pressable>
          ),
          headerRight: () =>
            manifest ? <Text style={styles.headerManifest}>{manifest.code}</Text> : null,
        }}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
          keyboardShouldPersistTaps="handled"
        >
          {labelPhoto}
          {form}
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <View style={[styles.footerInner, isTablet && styles.footerInnerTablet]}>
            <Text style={styles.footerNote}>
              {validationError && !sending
                ? validationError
                : `Se agregará al manifiesto ${manifest?.code ?? ''}`}
            </Text>
            <Button
              label={sending ? 'Enviando al sistema…' : 'Confirmar y enviar'}
              onPress={confirm}
              disabled={!!validationError}
              loading={sending}
              style={isTablet ? styles.footerButtonTablet : undefined}
            />
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </>
  )
}

function FieldRow({
  label,
  status,
  divider,
  children,
}: {
  label: string
  status: FieldStatus
  divider: boolean
  children: ReactNode
}) {
  const tone = toneColors[status.tone]
  return (
    <View style={[styles.field, divider && styles.fieldDivider]}>
      <View style={styles.fieldHeader}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Chip label={status.chip} background={tone.background} color={tone.text} />
      </View>
      {children}
      {status.help && (
        <Text style={[styles.help, { color: toneColors[status.helpTone].text }]}>
          {status.help}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 24 },
  contentTablet: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 28,
    gap: 24,
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
  },
  headerAction: { color: colors.brand, fontSize: 16, fontWeight: '500' },
  headerManifest: { color: colors.muted, fontFamily: fonts.mono, fontSize: 13 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  photoCardTablet: { flex: 1 },
  photoFrame: { height: 180, backgroundColor: colors.neutralSoft },
  photoFrameTablet: { height: 420 },
  photo: { flex: 1 },
  labelWrap: { flex: 1, justifyContent: 'center', padding: 16 },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  noPhotoText: { color: colors.muted, fontSize: 14 },
  photoMeta: { padding: 14, gap: 2 },
  photoTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  photoSubtitle: { fontSize: 13, color: colors.muted },
  statusLine: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  formColumn: { gap: 8, flex: 1 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  field: { padding: 14, gap: 8 },
  fieldDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  fieldHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.muted },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    fontSize: 17,
    color: colors.text,
    paddingVertical: Platform.OS === 'ios' ? 4 : 0,
  },
  mono: { fontFamily: fonts.mono, fontSize: 16 },
  multiline: { minHeight: 44, textAlignVertical: 'top' },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 10,
    marginHorizontal: -10,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  selectorPressed: { backgroundColor: colors.neutralSoft },
  searchIcon: { fontSize: 18, color: colors.muted },
  suffix: { fontSize: 15, color: colors.muted },
  help: { fontSize: 13 },
  carrierOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  carrierOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  carrierOptionSelected: { backgroundColor: colors.brand, borderColor: colors.brand },
  carrierOptionText: { fontSize: 14, fontWeight: '500', color: colors.text },
  carrierOptionTextSelected: { color: '#FFFFFF', fontWeight: '600' },
  alternate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  alternateText: { flex: 1, gap: 2 },
  alternateLabel: { fontSize: 12, color: colors.muted },
  alternateTracking: { fontFamily: fonts.mono, fontSize: 14, color: colors.text },
  alternateButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  alternateButtonText: { color: colors.brand, fontSize: 14, fontWeight: '600' },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerInner: { padding: 16, gap: 10 },
  footerInnerTablet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 28,
  },
  footerNote: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  footerButtonTablet: { minWidth: 260 },
})
