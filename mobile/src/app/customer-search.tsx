import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { useIntake } from '@/features/intake/intake-provider'
import { useCustomerSearch } from '@/features/packages/queries'
import type { Customer } from '@/features/packages/types'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import { colors, fonts, radius } from '@/shared/theme'

export default function CustomerSearchScreen() {
  const { field } = useLocalSearchParams<{ field?: 'customer' | 'locker' }>()
  const byLocker = field === 'locker'
  const { draft, updateDraftFields } = useIntake()
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query, 250)
  const customers = useCustomerSearch(debouncedQuery)
  const selectedLocker = draft?.fields.locker

  const pick = (customer: Customer) => {
    updateDraftFields({ customer: customer.name, locker: customer.locker })
    router.back()
  }

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={styles.title}>
              {byLocker ? 'Buscar casillero' : 'Buscar cliente'}
            </Text>
            <Text style={styles.subtitle}>
              Al elegir un cliente se llenan el nombre y el casillero.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            hitSlop={12}
          >
            <Text style={styles.cancel}>Cancelar</Text>
          </Pressable>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={byLocker ? 'Ej. PNE-05318' : 'Nombre del cliente o casillero'}
            placeholderTextColor={colors.subtle}
            autoFocus
            autoCapitalize={byLocker ? 'characters' : 'words'}
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.searchInput, byLocker && styles.mono]}
          />
          {customers.isFetching ? (
            <ActivityIndicator size="small" color={colors.muted} />
          ) : (
            query.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                onPress={() => setQuery('')}
                hitSlop={8}
              >
                <Text style={styles.clear}>✕</Text>
              </Pressable>
            )
          )}
        </View>
      </View>

      {customers.isPending ? (
        <ActivityIndicator color={colors.brand} style={styles.loading} />
      ) : (
        <FlatList
          style={styles.flex}
          data={customers.data}
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Sin resultados</Text>
              <Text style={styles.emptyBody}>
                No encontramos clientes que coincidan con “{debouncedQuery.trim()}”.
                Revisa el nombre o el código de casillero.
              </Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const selected = item.locker === selectedLocker
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => pick(item)}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && styles.divider,
                  selected && styles.rowSelected,
                  pressed && { backgroundColor: colors.background },
                ]}
              >
                <View style={styles.flex}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    <Text style={styles.locker}>{item.locker}</Text> · {item.country}
                  </Text>
                </View>
                {selected && <Text style={styles.check}>✓</Text>}
              </Pressable>
            )
          }}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  top: {
    paddingTop: 20,
    paddingBottom: 4,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    zIndex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 2 },
  cancel: { fontSize: 16, fontWeight: '500', color: colors.brand },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  searchIcon: { fontSize: 18, color: colors.muted },
  searchInput: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 8 },
  mono: { fontFamily: fonts.mono },
  clear: { fontSize: 14, color: colors.muted },
  loading: { marginTop: 24 },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
  },
  rowSelected: { backgroundColor: colors.highlight },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  name: { fontSize: 16, fontWeight: '600', color: colors.ink },
  meta: { fontSize: 14, color: colors.muted, marginTop: 2 },
  locker: { fontFamily: fonts.mono, color: colors.neutral },
  check: { fontSize: 18, fontWeight: '700', color: colors.brand },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  emptyBody: { fontSize: 14, color: colors.muted, textAlign: 'center' },
})
