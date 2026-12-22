import Ionicons from '@expo/vector-icons/Ionicons'
import * as Clipboard from 'expo-clipboard'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  LayoutAnimation,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useClientSession } from '@/features/auth/session-provider'
import { PackageCard } from '@/features/client/components/package-card'
import {
  isDelivered,
  quoteCalculatorUrl,
  warehouseAddress,
} from '@/features/client/package-helpers'
import { useClientPackages, useClientProfile } from '@/features/client/queries'
import { initialsOf } from '@/shared/format'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, fonts, radius } from '@/shared/theme'

export default function ClientHomeScreen() {
  const user = useClientSession()
  const isTablet = useIsTablet()
  const profile = useClientProfile()
  const packages = useClientPackages()
  const firstName = user.name.split(' ')[0]
  const [addressOpen, setAddressOpen] = useState(false)

  const list = packages.data ?? []
  const inTransit = list.filter(item => !isDelivered(item))
  const delivered = list.filter(isDelivered)
  const profileIncomplete =
    !!profile.data && (!profile.data.nit.trim() || !profile.data.mainAddress.trim())

  const addressLines = [
    { label: 'Dirección', value: warehouseAddress.street },
    { label: 'Suite', value: warehouseAddress.suite },
    { label: 'Casillero', value: user.clientId },
    { label: 'Ciudad', value: warehouseAddress.city },
    { label: 'Estado', value: warehouseAddress.state },
    { label: 'Código postal', value: warehouseAddress.zip },
    { label: 'Teléfono', value: warehouseAddress.phone },
  ]
  const fullAddress = [
    user.name,
    warehouseAddress.street,
    `${warehouseAddress.suite} ${user.clientId}`,
    `${warehouseAddress.city}, ${warehouseAddress.state} ${warehouseAddress.zip}`,
    warehouseAddress.phone,
  ].join('\n')

  const toggleAddress = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
    setAddressOpen(open => !open)
  }

  const refresh = () => {
    profile.refetch()
    packages.refetch()
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={styles.eyebrow}>MI CUENTA</Text>
            <Text style={styles.greeting}>¡Hola {firstName}!</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ver perfil"
            onPress={() => router.push('/client/account')}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{initialsOf(user.name)}</Text>
          </Pressable>
        </View>

        <View style={styles.lockerCard}>
          <Text style={styles.lockerEyebrow}>TU CASILLERO</Text>
          <Text style={styles.lockerCode}>{user.clientId}</Text>
          <Text style={styles.lockerHint}>
            Usa este código en todas tus compras para identificar tus paquetes.
          </Text>
        </View>

        {profileIncomplete && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/client/account')}
            style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
          >
            <Ionicons name="alert-circle" size={22} color={colors.warning} />
            <View style={styles.flex}>
              <Text style={styles.bannerTitle}>Completa tu perfil</Text>
              <Text style={styles.bannerBody}>
                Necesitamos tu NIT y dirección para entregarte tus paquetes.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.warning} />
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/client/prealert')}
          style={({ pressed }) => [
            styles.cta,
            pressed && { backgroundColor: colors.brandPressed },
          ]}
        >
          <View style={styles.ctaIcon}>
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.ctaTitle}>Pre-alertar paquete</Text>
            <Text style={styles.ctaSubtitle}>
              Avísanos que viene una compra en camino
            </Text>
          </View>
        </Pressable>

        <View style={styles.stats}>
          <Stat
            loading={packages.isPending}
            value={inTransit.length}
            label="En tránsito"
            onPress={() => openPackages('pending')}
          />
          <Stat
            loading={packages.isPending}
            value={delivered.length}
            label="Entregados"
            onPress={() => openPackages('delivered')}
          />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: addressOpen }}
              accessibilityHint={
                addressOpen ? 'Ocultar la dirección' : 'Mostrar la dirección'
              }
              onPress={toggleAddress}
              hitSlop={8}
              style={styles.cardToggle}
            >
              <Text style={styles.cardTitle}>Dirección para tus paquetes</Text>
              <Ionicons
                name={addressOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.muted}
              />
            </Pressable>
            <CopyButton label="Copiar todo" value={fullAddress} />
          </View>
          {addressOpen && (
            <>
              <Text style={styles.cardBody}>
                Usa esta dirección en Miami como dirección de envío en tus compras.
              </Text>
              <View style={styles.addressRows}>
                {addressLines.map(line => (
                  <View key={line.label} style={styles.addressRow}>
                    <View style={styles.flex}>
                      <Text style={styles.addressLabel}>{line.label}</Text>
                      <Text style={styles.addressValue}>{line.value}</Text>
                    </View>
                    <CopyButton
                      label={`Copiar ${line.label}`}
                      value={line.value}
                      iconOnly
                    />
                  </View>
                ))}
              </View>
            </>
          )}
        </View>

        {inTransit.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Paquetes en camino</Text>
              <Pressable accessibilityRole="link" onPress={() => openPackages('pending')}>
                <Text style={styles.sectionLink}>Ver paquetes</Text>
              </Pressable>
            </View>
            <View style={styles.list}>
              {inTransit.slice(0, isTablet ? 4 : 2).map(item => (
                <PackageCard key={item.id} item={item} />
              ))}
            </View>
          </>
        )}

        <View style={[styles.actions, isTablet && styles.actionsTablet]}>
          <ActionCard
            icon="calculator-outline"
            inRow={isTablet}
            title="Cotiza tus paquetes"
            body="Calcula el costo de envío antes de comprar."
            onPress={() => WebBrowser.openBrowserAsync(quoteCalculatorUrl)}
          />
          <ActionCard
            icon="pricetags-outline"
            inRow={isTablet}
            title="Promociones"
            body="Descuentos y beneficios para tus envíos."
            onPress={() =>
              Alert.alert(
                'Promociones',
                'De momento no cuentas con ninguna promoción disponible.'
              )
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function openPackages(tab: 'pending' | 'delivered') {
  router.push({ pathname: '/client/packages', params: { tab, at: String(Date.now()) } })
}

function Stat({
  value,
  label,
  loading,
  onPress,
}: {
  value: number
  label: string
  loading: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator color={colors.brand} style={styles.statLoading} />
      ) : (
        <Text style={styles.statValue}>{value}</Text>
      )}
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statLink}>Ver paquetes ›</Text>
    </Pressable>
  )
}

function ActionCard({
  icon,
  title,
  body,
  inRow,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  body: string
  inRow: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        styles.actionCard,
        inRow && styles.actionInRow,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={22} color={colors.brand} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.cardBody}>{body}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
    </Pressable>
  )
}

function CopyButton({
  label,
  value,
  iconOnly,
}: {
  label: string
  value: string
  iconOnly?: boolean
}) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timeout)
  }, [copied])

  const copy = async () => {
    await Clipboard.setStringAsync(value)
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    setCopied(true)
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={copy}
      hitSlop={6}
      style={({ pressed }) => [
        styles.copy,
        iconOnly && styles.copyIcon,
        copied && styles.copied,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={copied ? 'checkmark' : 'copy-outline'}
        size={16}
        color={copied ? colors.success : colors.brand}
      />
      {!iconOnly && (
        <Text style={[styles.copyLabel, copied && { color: colors.success }]}>
          {copied ? 'Copiado' : label}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  content: { padding: 20, gap: 16, paddingBottom: 32 },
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
  lockerCard: {
    backgroundColor: colors.navy,
    borderRadius: radius.lg,
    padding: 20,
    gap: 4,
  },
  lockerEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: 'rgba(255,255,255,0.7)',
  },
  lockerCode: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: fonts.mono,
  },
  lockerHint: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.lg,
    padding: 14,
  },
  bannerTitle: { fontSize: 15, fontWeight: '700', color: colors.warning },
  bannerBody: { fontSize: 13, color: colors.warning, marginTop: 2 },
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
  statLoading: { alignSelf: 'flex-start', height: 34 },
  statValue: { fontSize: 28, fontWeight: '700', color: colors.ink },
  statLabel: { fontSize: 14, color: colors.muted, marginTop: 2 },
  statLink: { fontSize: 13, fontWeight: '600', color: colors.brand, marginTop: 8 },
  actions: { gap: 12, marginTop: 4 },
  actionsTablet: { flexDirection: 'row' },
  actionInRow: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardToggle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { flexShrink: 1, fontSize: 17, fontWeight: '700', color: colors.ink },
  cardBody: { fontSize: 14, color: colors.muted, marginTop: 4 },
  addressRows: { marginTop: 12 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  addressLabel: { fontSize: 12, color: colors.muted },
  addressValue: { fontSize: 16, fontWeight: '600', color: colors.ink, marginTop: 2 },
  copy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  copyIcon: { paddingHorizontal: 9 },
  copied: { backgroundColor: colors.successSoft },
  copyLabel: { fontSize: 13, fontWeight: '600', color: colors.brand },
  actionCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  sectionLink: { fontSize: 15, fontWeight: '500', color: colors.brand },
  list: { gap: 12 },
})
