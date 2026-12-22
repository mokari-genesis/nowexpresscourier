import Ionicons from '@expo/vector-icons/Ionicons'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native'

import { PhotoThumbnails, PhotoViewer } from '@/features/client/components/package-photos'
import {
  amountDueQ,
  formatPounds,
  formatQuetzales,
  hasCompleteDocuments,
  isDelivered,
  statusColors,
} from '@/features/client/package-helpers'
import { useAttachPackageDocument, useClientPackage } from '@/features/client/queries'
import type {
  AttachedFile,
  ClientPackageStatus,
  DocumentKind,
} from '@/features/client/types'
import { formatShortDate } from '@/shared/format'
import { useIsTablet } from '@/shared/hooks/use-is-tablet'
import { colors, fonts, radius } from '@/shared/theme'
import { AttachmentField } from '@/shared/ui/attachment-field'
import { Chip } from '@/shared/ui/chip'

const timeline: ClientPackageStatus[] = [
  'Pre-alertado',
  'En Miami',
  'En tránsito',
  'En aduana',
  'Listo para entrega',
  'Entregado',
]

const formatDate = (iso: string | null) => (iso ? formatShortDate(new Date(iso)) : '—')

export default function ClientPackageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const isTablet = useIsTablet()
  const query = useClientPackage(id)
  const attach = useAttachPackageDocument(id)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)
  const item = query.data

  if (!item) {
    return (
      <View style={styles.center}>
        {query.isError ? (
          <Text style={styles.muted}>{query.error.message}</Text>
        ) : (
          <ActivityIndicator color={colors.brand} />
        )}
      </View>
    )
  }

  const status = statusColors[item.status]
  const stepIndex = timeline.indexOf(item.status)
  const weighed = item.weightLb !== null
  const pendingKind = attach.isPending ? attach.variables?.kind : undefined
  const setDocument = (kind: DocumentKind) => (file: AttachedFile | null) =>
    attach.mutate({ kind, file })

  return (
    <ScrollView
      contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
    >
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Text style={styles.description}>{item.description}</Text>
          <Chip label={item.status} background={status.background} color={status.color} />
        </View>
        <Text selectable style={styles.tracking}>
          {item.tracking}
        </Text>

        <View style={styles.timeline}>
          {timeline.map((step, index) => {
            const done = index <= stepIndex
            return (
              <View key={step} style={styles.step}>
                <View style={[styles.stepBar, done && styles.stepBarDone]} />
                <Text
                  numberOfLines={2}
                  style={[
                    styles.stepLabel,
                    index === stepIndex && styles.stepLabelCurrent,
                  ]}
                >
                  {step}
                </Text>
              </View>
            )
          })}
        </View>
      </View>

      <View style={styles.card}>
        <View>
          <Text style={styles.sectionTitle}>Fotos del paquete</Text>
          <Text style={[styles.muted, styles.sectionHint]}>
            {item.photos.length > 0
              ? 'Tomadas en la bodega de Miami al recibir tu paquete.'
              : 'Agregaremos fotos cuando tu paquete llegue a la bodega en Miami.'}
          </Text>
        </View>
        {item.photos.length > 0 && (
          <PhotoThumbnails photos={item.photos} onPress={setViewerIndex} />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Información</Text>
        <Row label="Estado" value={item.status} />
        <Row label="Peso" value={formatPounds(item.weightLb)} />
        <Row label="Guía" value={item.guide ?? 'No asignada'} mono={!!item.guide} />
        <Row label="Proveedor" value={item.supplier ?? '—'} />
        <Row label="Precio declarado" value={formatQuetzales(item.priceQ)} />
        <Row label="Pre-alertado" value={formatDate(item.createdAt)} />
        <Row label="Fecha de ingreso" value={formatDate(item.receivedAt)} />
        {isDelivered(item) && (
          <Row label="Fecha de entrega" value={formatDate(item.deliveredAt)} />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Cobro</Text>
        {weighed ? (
          <>
            <Row label="Flete" value={formatQuetzales(item.freightQ)} />
            <Row label="Impuestos (DAI + IVA)" value={formatQuetzales(item.taxesQ)} />
            <Row label="Fee de protección" value={formatQuetzales(item.protectionFeeQ)} />
            {item.advanceQ > 0 && (
              <Row label="Anticipo" value={`- ${formatQuetzales(item.advanceQ)}`} />
            )}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                {isDelivered(item) ? 'Total pagado' : 'Total a pagar'}
              </Text>
              <Text style={styles.totalValue}>{formatQuetzales(amountDueQ(item))}</Text>
            </View>
          </>
        ) : (
          <Text style={styles.muted}>
            Calcularemos el cobro cuando tu paquete llegue y se pese en Miami.
          </Text>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.documentsHeader}>
          <Text style={[styles.sectionTitle, styles.flex]}>Documentos</Text>
          <Ionicons
            name={hasCompleteDocuments(item) ? 'checkmark-circle' : 'alert-circle'}
            size={18}
            color={hasCompleteDocuments(item) ? colors.success : colors.warning}
          />
          <Text
            style={[
              styles.documentsStatus,
              { color: hasCompleteDocuments(item) ? colors.success : colors.warning },
            ]}
          >
            {hasCompleteDocuments(item) ? 'Completa' : 'Incompleta'}
          </Text>
        </View>
        <AttachmentField
          label="Factura"
          file={item.invoice}
          onChange={setDocument('invoice')}
          busy={pendingKind === 'invoice'}
        />
        <AttachmentField
          label="Comprobante de pago"
          file={item.paymentProof}
          onChange={setDocument('paymentProof')}
          busy={pendingKind === 'paymentProof'}
        />
        {attach.isError && <Text style={styles.error}>{attach.error.message}</Text>}
      </View>

      {viewerIndex !== null && (
        <PhotoViewer
          photos={item.photos}
          initialIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </ScrollView>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text selectable style={[styles.rowValue, mono && styles.mono]}>
        {value}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  contentTablet: { padding: 32, maxWidth: 720, width: '100%', alignSelf: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  description: { flex: 1, fontSize: 20, fontWeight: '700', color: colors.ink },
  tracking: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.neutral,
    marginTop: -4,
  },
  timeline: { flexDirection: 'row', gap: 4, marginTop: 4 },
  step: { flex: 1, gap: 6 },
  stepBar: { height: 4, borderRadius: 2, backgroundColor: colors.divider },
  stepBarDone: { backgroundColor: colors.brand },
  stepLabel: { fontSize: 10, color: colors.subtle },
  stepLabelCurrent: { color: colors.brand, fontWeight: '700' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  sectionHint: { marginTop: 4 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  rowLabel: { fontSize: 15, color: colors.muted },
  rowValue: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
    textAlign: 'right',
  },
  mono: { fontFamily: fonts.mono, fontSize: 14 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: colors.ink },
  totalValue: { fontSize: 20, fontWeight: '700', color: colors.brand },
  muted: { fontSize: 14, color: colors.muted },
  documentsHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  documentsStatus: { fontSize: 14, fontWeight: '600' },
  error: { fontSize: 14, color: colors.danger },
})
