import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useClientSession } from '@/features/auth/session-provider'
import { PackageCard } from '@/features/client/components/package-card'
import {
  formatQuetzales,
  isDelivered,
  summarize,
} from '@/features/client/package-helpers'
import { useClientPackages } from '@/features/client/queries'
import { matchesSearch } from '@/shared/format'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, radius } from '@/shared/theme'
import { SegmentedControl } from '@/shared/ui/segmented-control'

type PackagesTab = 'pending' | 'delivered'

export default function ClientPackagesScreen() {
  const { clientId } = useClientSession()
  const isTablet = useIsTablet()
  const params = useLocalSearchParams<{ tab?: string; at?: string }>()
  const packages = useClientPackages()
  const [tab, setTab] = useState<PackagesTab>('pending')
  const [handledLink, setHandledLink] = useState<string | undefined>(undefined)
  const [query, setQuery] = useState('')

  if (params.at !== handledLink) {
    setHandledLink(params.at)
    if (params.tab === 'pending' || params.tab === 'delivered') setTab(params.tab)
  }

  const all = packages.data ?? []
  const pending = all.filter(item => !isDelivered(item))
  const delivered = all.filter(isDelivered)
  const visible = (tab === 'pending' ? pending : delivered).filter(item =>
    matchesSearch(`${item.tracking} ${item.description} ${item.supplier ?? ''}`, query)
  )
  const totals = summarize(tab === 'pending' ? pending : delivered)

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <FlatList
        data={visible}
        keyExtractor={item => item.id}
        key={isTablet ? 'grid' : 'list'}
        numColumns={isTablet ? 2 : 1}
        columnWrapperStyle={isTablet ? styles.gridRow : undefined}
        contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => void packages.refetch()} />
        }
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>CASILLERO {clientId}</Text>
              <Text style={styles.title}>Mis paquetes</Text>
            </View>

            <SegmentedControl
              value={tab}
              onChange={setTab}
              options={[
                { value: 'pending', label: `Pendientes (${pending.length})` },
                { value: 'delivered', label: `Entregados (${delivered.length})` },
              ]}
            />

            <View style={styles.summary}>
              <Summary label="Paquetes" value={String(totals.count)} />
              <Summary
                label="Libras"
                value={String(Number(totals.weightLb.toFixed(1)))}
              />
              <Summary
                label={tab === 'pending' ? 'Por pagar' : 'Pagado'}
                value={formatQuetzales(totals.amountQ)}
              />
            </View>

            <View style={styles.search}>
              <Ionicons name="search" size={18} color={colors.subtle} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar tracking, descripción o tienda"
                placeholderTextColor={colors.subtle}
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
                style={styles.searchInput}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={isTablet ? styles.gridItem : undefined}>
            <PackageCard item={item} />
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          packages.isPending ? (
            <ActivityIndicator color={colors.brand} style={styles.loading} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={36} color={colors.subtle} />
              <Text style={styles.emptyTitle}>
                {query
                  ? 'Sin resultados'
                  : tab === 'pending'
                    ? 'No tienes paquetes pendientes'
                    : 'Aún no tienes paquetes entregados'}
              </Text>
              {!query && tab === 'pending' && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/client/prealert')}
                >
                  <Text style={styles.emptyLink}>Pre-alertar un paquete</Text>
                </Pressable>
              )}
            </View>
          )
        }
      />
    </SafeAreaView>
  )
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.summaryValue}>
        {value}
      </Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 32 },
  contentTablet: { padding: 32, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  header: { gap: 16, marginBottom: 16 },
  eyebrow: { fontSize: 12, fontWeight: '600', color: colors.muted, letterSpacing: 0.6 },
  title: { fontSize: 28, fontWeight: '700', color: colors.ink, marginTop: 2 },
  summary: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
  },
  summaryItem: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  summaryValue: { fontSize: 18, fontWeight: '700', color: colors.ink },
  summaryLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 10 },
  separator: { height: 12 },
  gridRow: { gap: 12 },
  gridItem: { flex: 1 },
  loading: { padding: 32 },
  empty: { alignItems: 'center', gap: 8, padding: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  emptyLink: { fontSize: 15, fontWeight: '600', color: colors.brand },
})
