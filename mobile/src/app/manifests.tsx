import { router } from 'expo-router'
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
import { useManifests } from '@/features/packages/queries'
import { matchesSearch } from '@/shared/format'
import { colors, fonts, radius } from '@/shared/theme'

export default function ManifestPickerSheet() {
  const { manifestId, setManifestId } = useIntake()
  const manifests = useManifests()
  const [query, setQuery] = useState('')

  const results = (manifests.data ?? []).filter(m =>
    matchesSearch(`${m.code} ${m.route} ${m.detail}`, query)
  )

  const pick = (id: string) => {
    setManifestId(id)
    router.back()
  }

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Seleccionar manifiesto</Text>
            {manifests.data && (
              <Text style={styles.subtitle}>
                {manifests.data.length} manifiestos activos
              </Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            hitSlop={12}
          >
            <Text style={styles.done}>Listo</Text>
          </Pressable>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar por código, ruta o destino"
            placeholderTextColor={colors.subtle}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {query.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              onPress={() => setQuery('')}
              hitSlop={8}
            >
              <Text style={styles.clear}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      {manifests.isPending ? (
        <ActivityIndicator color={colors.brand} style={styles.loading} />
      ) : (
        <FlatList
          style={styles.flex}
          data={results}
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Sin resultados</Text>
              <Text style={styles.emptyBody}>
                No hay manifiestos activos que coincidan con “{query.trim()}”.
              </Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const selected = item.id === manifestId
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => pick(item.id)}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && styles.divider,
                  selected && styles.rowSelected,
                  pressed && { backgroundColor: colors.background },
                ]}
              >
                <View style={styles.flex}>
                  <View style={styles.codeLine}>
                    <Text style={styles.code}>{item.code}</Text>
                    <Text style={styles.route}>{item.route}</Text>
                  </View>
                  <Text style={styles.detail}>{item.detail}</Text>
                  <Text style={styles.count}>{item.packageCount} paquetes</Text>
                </View>
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <View style={styles.radioDot} />}
                </View>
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
  top: {
    paddingTop: 20,
    paddingBottom: 4,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    zIndex: 1,
  },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 2 },
  done: { fontSize: 16, fontWeight: '600', color: colors.brand },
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
  clear: { fontSize: 14, color: colors.muted },
  loading: { marginTop: 24 },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 12,
    borderRadius: radius.sm,
  },
  rowSelected: { backgroundColor: colors.highlight },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  codeLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  code: { fontSize: 16, fontWeight: '700', fontFamily: fonts.mono, color: colors.ink },
  route: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.neutral,
    backgroundColor: colors.neutralSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  detail: { fontSize: 14, color: colors.muted, marginTop: 2 },
  count: { fontSize: 13, color: colors.subtle, marginTop: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.disabled,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.brand },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.brand },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  emptyBody: { fontSize: 14, color: colors.muted, textAlign: 'center' },
})
