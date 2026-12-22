import { colors } from '@/shared/theme'

import type { ClientPackage, ClientPackageStatus } from './types'

export const warehouseAddress = {
  street: '8518 NW 66th Street',
  suite: 'Suite 502',
  state: 'Florida',
  city: 'Miami',
  zip: '33195-2684',
  phone: '(786) 803 8266',
} as const

export const quoteCalculatorUrl =
  'https://app.calconic.com/api/embed/calculator/60bd7d29740dce001fcac434'

export const isDelivered = (item: ClientPackage) => item.status === 'Entregado'

export const hasCompleteDocuments = (item: ClientPackage) =>
  item.invoice !== null && item.paymentProof !== null

export const amountDueQ = (item: ClientPackage) =>
  item.freightQ + item.taxesQ + item.protectionFeeQ - item.advanceQ

export function summarize(packages: ClientPackage[]) {
  return packages.reduce(
    (totals, item) => ({
      count: totals.count + 1,
      weightLb: totals.weightLb + (item.weightLb ?? 0),
      amountQ: totals.amountQ + amountDueQ(item),
    }),
    { count: 0, weightLb: 0, amountQ: 0 }
  )
}

export const statusColors: Record<
  ClientPackageStatus,
  { background: string; color: string }
> = {
  'Pre-alertado': { background: colors.neutralSoft, color: colors.neutral },
  'En Miami': { background: colors.brandSoft, color: colors.brand },
  'En tránsito': { background: colors.brandSoft, color: colors.brand },
  'En aduana': { background: colors.warningSoft, color: colors.warning },
  'Listo para entrega': { background: colors.successSoft, color: colors.success },
  Entregado: { background: colors.successSoft, color: colors.success },
}

export function formatQuetzales(amount: number) {
  const [whole, cents] = Math.abs(amount).toFixed(2).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${amount < 0 ? '-' : ''}Q ${grouped}.${cents}`
}

export function formatPounds(weightLb: number | null) {
  if (weightLb === null) return 'Por pesar'
  return `${Number(weightLb.toFixed(1))} lb`
}
