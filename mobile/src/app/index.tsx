import { router } from 'expo-router'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useSession } from '@/features/auth/session-provider'
import { useIntake } from '@/features/intake/intake-provider'
import {
  useManifests,
  useRecentPackages,
  useTodayCount,
} from '@/features/packages/queries'
import type { PackageRecord } from '@/features/packages/types'
import { formatClock, formatLongDate, formatShortDate, initialsOf } from '@/shared/format'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, fonts, radius } from '@/shared/theme'
import { CarrierBadge } from '@/shared/ui/carrier-badge'
import { Chip } from '@/shared/ui/chip'

export default function HomeScreen() {
  const { user, signOut } = useSession()
  const { manifestId, lastRegistered } = useIntake()
  const isTablet = useIsTablet()
  const rows = isTablet ? 7 : 4

  const manifests = useManifests()
  const recent = useRecentPackages(manifestId, rows)
  const todayCount = useTodayCount()
  const manifest = manifests.data?.find(m => m.id === manifestId)
  const firstName = user?.name.split(' ')[0] ?? ''
  const now = new Date()

  const confirmSignOut = () =>
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: signOut },
    ])

  const refresh = () => {
    manifests.refetch()
    recent.refetch()
    todayCount.refetch()
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={styles.eyebrow}>
              {user?.warehouse?.toUpperCase()} ·{' '}
              {isTablet ? formatLongDate(now) : formatShortDate(now)}
            </Text>
            <Text style={styles.greeting}>Hola, {firstName}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
            onPress={confirmSignOut}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{initialsOf(user?.name ?? '')}</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityHint="Cambiar de manifiesto"
          onPress={() => router.push('/manifests')}
          style={({ pressed }) => [styles.manifestCard, pressed && styles.pressed]}
        >
          <View style={styles.flex}>
            <Text style={styles.manifestEyebrow}>MANIFIESTO ACTIVO</Text>
            {manifest ? (
              <>
                <Text style={styles.manifestCode}>{manifest.code}</Text>
                <Text style={styles.manifestDetail}>
                  {manifest.route} · {manifest.detail}
                </Text>
              </>
            ) : (
              <ActivityIndicator color={colors.brand} style={styles.manifestLoading} />
            )}
          </View>
          <View style={styles.changeButton}>
            <Text style={styles.changeLabel}>Cambiar</Text>
            <Text style={styles.changeChevron}>⌄</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/scan')}
          style={({ pressed }) => [
            styles.cta,
            pressed && { backgroundColor: colors.brandPressed },
          ]}
        >
          <View style={styles.ctaIcon}>
            <Text style={styles.ctaIconText}>⌗</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.ctaTitle}>Registrar paquete</Text>
            <Text style={styles.ctaSubtitle}>
              {isTablet
                ? 'Toma una foto de la etiqueta y el asistente llena los datos'
                : 'Toma una foto de la etiqueta'}
            </Text>
          </View>
        </Pressable>

        <View style={styles.stats}>
          <Stat value={todayCount.data} label="Registrados hoy" />
          <Stat value={manifest?.packageCount} label="En este manifiesto" />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Últimos registrados</Text>
          <Text style={styles.sectionLink}>Ver todos</Text>
        </View>

        <View style={styles.list}>
          {recent.isPending ? (
            <ActivityIndicator color={colors.brand} style={styles.listLoading} />
          ) : recent.data?.length ? (
            <>
              {isTablet && <TableHeader />}
              {recent.data.map((item, index) => (
                <PackageRow
                  key={item.id}
                  item={item}
                  first={index === 0}
                  isNew={item.id === lastRegistered?.package.id}
                  tablet={isTablet}
                />
              ))}
            </>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Aún no hay paquetes</Text>
              <Text style={styles.emptyBody}>
                Los paquetes que registres en {manifest?.code} aparecerán aquí.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function Stat({ value, label }: { value: number | undefined; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value ?? '—'}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

function TableHeader() {
  return (
    <View style={[styles.row, styles.tableHeader]}>
      <Text style={[styles.th, styles.colCustomer]}>CLIENTE</Text>
      <Text style={[styles.th, styles.colLocker]}>CASILLERO</Text>
      <Text style={[styles.th, styles.colTracking]}>TRACKING</Text>
      <Text style={[styles.th, styles.colWeight]}>PESO</Text>
      <Text style={[styles.th, styles.colTime]}>HORA</Text>
    </View>
  )
}

function PackageRow({
  item,
  first,
  isNew,
  tablet,
}: {
  item: PackageRecord
  first: boolean
  isNew: boolean
  tablet: boolean
}) {
  const time = formatClock(new Date(item.registeredAt))
  const rowStyle = [
    styles.row,
    !first && styles.rowDivider,
    isNew && first && { backgroundColor: colors.highlight },
  ]
  const newChip = isNew ? (
    <Chip label="Nuevo" background={colors.brandSoft} color={colors.brand} />
  ) : null

  if (tablet) {
    return (
      <View style={rowStyle}>
        <View style={[styles.colCustomer, styles.customerCell]}>
          <CarrierBadge carrier={item.carrier} />
          <Text style={styles.customer} numberOfLines={1}>
            {item.customer}
          </Text>
          {newChip}
        </View>
        <Text style={[styles.mono, styles.colLocker]}>{item.locker}</Text>
        <Text style={[styles.mono, styles.colTracking]} numberOfLines={1}>
          {item.tracking}
        </Text>
        <Text style={[styles.cell, styles.colWeight]}>{item.weightLb} lb</Text>
        <Text style={[styles.cell, styles.colTime]}>{time}</Text>
      </View>
    )
  }

  return (
    <View style={rowStyle}>
      <CarrierBadge carrier={item.carrier} />
      <View style={styles.flex}>
        <Text style={styles.customer} numberOfLines={1}>
          {item.customer}
        </Text>
        <Text style={styles.rowMeta}>
          <Text style={styles.mono}>{item.locker}</Text> · {item.weightLb} lb
        </Text>
      </View>
      <View style={styles.rowEnd}>
        <Text style={styles.cell}>{time}</Text>
        {newChip}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  contentTablet: { padding: 32, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrow: { fontSize: 12, fontWeight: '600', color: colors.muted, letterSpacing: 0.6 },
  greeting: { fontSize: 28, fontWeight: '700', color: colors.ink, marginTop: 2 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontWeight: '700' },
  manifestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  manifestEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    letterSpacing: 0.8,
  },
  manifestCode: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
    fontFamily: fonts.mono,
    marginTop: 4,
  },
  manifestDetail: { fontSize: 14, color: colors.muted, marginTop: 2 },
  manifestLoading: { alignSelf: 'flex-start', marginTop: 8 },
  changeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  changeLabel: { fontSize: 14, fontWeight: '600', color: colors.brand },
  changeChevron: { fontSize: 14, color: colors.brand, marginTop: -4 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    padding: 20,
  },
  ctaIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaIconText: { fontSize: 26, color: '#FFFFFF' },
  ctaTitle: { fontSize: 19, fontWeight: '700', color: '#FFFFFF' },
  ctaSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  statValue: { fontSize: 28, fontWeight: '700', color: colors.ink },
  statLabel: { fontSize: 13, color: colors.muted, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  sectionLink: { fontSize: 15, fontWeight: '500', color: colors.brand },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  listLoading: { padding: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  rowMeta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  rowEnd: { alignItems: 'flex-end', gap: 4 },
  customer: { fontSize: 15, fontWeight: '600', color: colors.ink, flexShrink: 1 },
  cell: { fontSize: 14, color: colors.muted },
  mono: { fontFamily: fonts.mono, fontSize: 13, color: colors.neutral },
  tableHeader: { backgroundColor: colors.background, paddingVertical: 10 },
  th: { fontSize: 11, fontWeight: '700', color: colors.muted, letterSpacing: 0.6 },
  customerCell: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  colCustomer: { flex: 3 },
  colLocker: { flex: 1.3 },
  colTracking: { flex: 2.2 },
  colWeight: { flex: 0.9, textAlign: 'right' },
  colTime: { flex: 0.8, textAlign: 'right' },
  empty: { padding: 24, alignItems: 'center', gap: 4 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  emptyBody: { fontSize: 14, color: colors.muted, textAlign: 'center' },
})
