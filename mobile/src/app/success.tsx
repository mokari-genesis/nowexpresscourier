import { Redirect, router } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useIntake } from '@/features/intake/intake-provider'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, fonts, radius } from '@/shared/theme'
import { Button } from '@/shared/ui/button'

export default function SuccessScreen() {
  const { lastRegistered } = useIntake()
  const isTablet = useIsTablet()
  if (!lastRegistered) return <Redirect href="/" />

  const { package: pkg, manifest } = lastRegistered
  const rows: [string, string, boolean][] = [
    ['Tracking', pkg.tracking, true],
    ['Cliente', pkg.customer, false],
    ['Casillero', pkg.locker, true],
    ['Peso', `${pkg.weightLb} lb`, false],
    ['Descripción', pkg.description, false],
  ]
  if (pkg.notes) rows.push(['Notas', pkg.notes, false])
  const photos = [
    pkg.labelPhotoUri && 'Etiqueta',
    pkg.scalePhotoUri && 'Báscula',
    pkg.contentsPhotoUri && 'Contenido',
  ].filter(Boolean)
  if (photos.length) rows.push(['Fotos', photos.join(', '), false])

  const actions = [
    <Button
      key="next"
      label="Registrar siguiente paquete"
      onPress={() => router.replace('/scan')}
      style={isTablet ? styles.actionTablet : undefined}
    />,
    <Button
      key="home"
      label="Volver al inicio"
      variant="secondary"
      onPress={() => router.dismissTo('/')}
      style={isTablet ? styles.actionTablet : undefined}
    />,
  ]

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.inner, isTablet && styles.innerTablet]}>
          <View style={styles.check}>
            <Text style={styles.checkMark}>✓</Text>
          </View>
          <Text style={styles.title}>Paquete registrado</Text>
          <Text style={styles.subtitle}>
            Se agregó a <Text style={styles.code}>{manifest.code}</Text> y ya está
            disponible en el sistema.
          </Text>

          <View style={styles.card}>
            {rows.map(([label, value, mono], index) => (
              <View key={label} style={[styles.row, index > 0 && styles.rowDivider]}>
                <Text style={styles.rowLabel}>{label}</Text>
                <Text style={[styles.rowValue, mono && styles.mono]} numberOfLines={1}>
                  {value}
                </Text>
              </View>
            ))}
          </View>

          <Text style={styles.countLine}>
            Llevas {manifest.packageCount} paquetes en este manifiesto
          </Text>

          <View style={[styles.actions, isTablet && styles.actionsTablet]}>
            {isTablet ? [...actions].reverse() : actions}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  inner: { gap: 14, alignItems: 'stretch' },
  innerTablet: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  check: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  checkMark: { fontSize: 34, color: colors.success, fontWeight: '700' },
  title: { fontSize: 26, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 21 },
  code: { fontFamily: fonts.mono, color: colors.ink },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    padding: 14,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  rowLabel: { fontSize: 14, color: colors.muted },
  rowValue: { fontSize: 15, fontWeight: '600', color: colors.ink, flexShrink: 1 },
  mono: { fontFamily: fonts.mono, fontWeight: '500' },
  countLine: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  actions: { gap: 10, marginTop: 8 },
  actionsTablet: { flexDirection: 'row' },
  actionTablet: { flex: 1 },
})
