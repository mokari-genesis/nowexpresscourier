import type {
  LifecycleAccount,
  LifecycleBucket,
  Opportunity,
  PipelineKpis,
} from '../types'

/** Days without activity before an account is considered lost (PoC threshold). */
export const LOST_INACTIVITY_DAYS = 90

/** Days since first package to still count as "nuevo". */
export const NEW_ACCOUNT_DAYS = 30

function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime()
  const to = new Date(toIso).getTime()
  return Math.floor((to - from) / (1000 * 60 * 60 * 24))
}

export function classifyLifecycleAccount(
  account: LifecycleAccount,
  asOfIso: string
): LifecycleBucket {
  const daysSinceActivity = daysBetween(account.lastActivityAt, asOfIso)
  if (daysSinceActivity >= LOST_INACTIVITY_DAYS) {
    return 'perdido'
  }

  const daysSinceFirst = daysBetween(account.firstPackageAt, asOfIso)
  if (daysSinceFirst <= NEW_ACCOUNT_DAYS) {
    return 'nuevo'
  }

  return 'retenido'
}

export function summarizeLifecycle(
  accounts: LifecycleAccount[],
  asOfIso: string
): Pick<PipelineKpis, 'nuevos' | 'retenidos' | 'perdidos'> {
  let nuevos = 0
  let retenidos = 0
  let perdidos = 0

  for (const account of accounts) {
    const bucket = classifyLifecycleAccount(account, asOfIso)
    if (bucket === 'nuevo') nuevos += 1
    if (bucket === 'retenido') retenidos += 1
    if (bucket === 'perdido') perdidos += 1
  }

  return { nuevos, retenidos, perdidos }
}

export function computePipelineKpis(
  opportunities: Opportunity[],
  accounts: LifecycleAccount[],
  asOfIso: string
): PipelineKpis {
  const openCount = opportunities.filter(
    (item) => item.stage !== 'ganado' && item.stage !== 'perdido'
  ).length
  const wonCount = opportunities.filter(
    (item) => item.stage === 'ganado'
  ).length
  const lostCount = opportunities.filter(
    (item) => item.stage === 'perdido'
  ).length
  const closed = wonCount + lostCount
  const conversionRate =
    closed === 0 ? 0 : Math.round((wonCount / closed) * 100)

  const pipelineValue = opportunities
    .filter((item) => item.stage !== 'ganado' && item.stage !== 'perdido')
    .reduce((sum, item) => sum + item.estimatedValue, 0)

  const lifecycle = summarizeLifecycle(accounts, asOfIso)

  return {
    openCount,
    wonCount,
    lostCount,
    conversionRateLabel: `${conversionRate}%`,
    pipelineValue,
    ...lifecycle,
  }
}
