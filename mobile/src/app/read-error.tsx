import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { manualDraft, useIntake } from '@/features/intake/intake-provider'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, radius } from '@/shared/theme'
import { Button } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'

export default function ReadErrorScreen() {
  const { reason } = useLocalSearchParams<{ reason?: string }>()
  const { draft, setDraft } = useIntake()
  const isTablet = useIsTablet()
  const device = isTablet ? 'el iPad' : 'el teléfono'

  const tips = [
    `Acerca ${device} hasta que la etiqueta llene el recuadro`,
    'Evita reflejos de la cinta adhesiva o de la luz',
    `Mantén ${isTablet ? 'el equipo' : 'el teléfono'} quieto al tomar la foto`,
  ]

  const retry = () => {
    if (!draft?.scale) setDraft(null)
    router.replace({ pathname: '/scan', params: draft?.scale ? { retry: 'label' } : {} })
  }

  const enterManually = () => {
    if (!draft) setDraft(manualDraft())
    router.replace('/review')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.inner, isTablet && styles.innerTablet]}>
          <View style={styles.preview}>
            {draft?.photoUri ? (
              <Image
                source={{ uri: draft.photoUri }}
                style={styles.photo}
                contentFit="cover"
                blurRadius={8}
              />
            ) : (
              <Text style={styles.previewIcon}>!</Text>
            )}
          </View>

          <View style={styles.chip}>
            <Chip
              label="Foto borrosa"
              background={colors.warningSoft}
              color={colors.warning}
            />
          </View>
          <Text style={styles.title}>No pudimos leer la etiqueta</Text>
          <Text style={styles.body}>
            {reason ?? 'El asistente no encontró el tracking ni el casillero en la foto.'}
          </Text>

          <View style={styles.tips}>
            {tips.map((tip, index) => (
              <View key={tip} style={[styles.tip, index > 0 && styles.tipDivider]}>
                <View style={styles.tipNumber}>
                  <Text style={styles.tipNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.actions, isTablet && styles.actionsTablet]}>
            <Button label="Reintentar" onPress={retry} style={styles.action} />
            <Button
              label="Continuar sin etiqueta"
              variant="secondary"
              onPress={enterManually}
              style={styles.action}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  inner: { gap: 12 },
  innerTablet: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  preview: {
    height: 160,
    borderRadius: radius.lg,
    backgroundColor: colors.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 8,
  },
  photo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  previewIcon: { fontSize: 44, fontWeight: '800', color: colors.warning },
  chip: { alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  body: { fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 21 },
  tips: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  tipDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  tipNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipNumberText: { color: colors.brand, fontWeight: '700', fontSize: 13 },
  tipText: { flex: 1, fontSize: 15, color: colors.ink },
  actions: { gap: 10, marginTop: 8 },
  actionsTablet: { flexDirection: 'row' },
  action: { flexGrow: 1 },
})
