import {
  getSeedOpportunities,
  PIPELINE_AS_OF,
  SEED_CLIENTS,
  SEED_LIFECYCLE_ACCOUNTS,
} from '../data/seedPipeline'
import { filterOpportunities } from '../domain/filters'
import { computePipelineKpis } from '../domain/lifecycle'
import {
  canTransitionTo,
  requiresLinkedClient,
  requiresLossReason,
} from '../domain/stages'
import type {
  AddOpportunityNoteInput,
  CreateOpportunityInput,
  LinkedClient,
  MoveStageInput,
  Opportunity,
  PipelineKpis,
  PipelineListFilters,
} from '../types'

const STORAGE_KEY = 'nowexpress-pipeline-repo'

function delay<T>(value: T, ms = 120): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function loadOpportunities(): Opportunity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seed = getSeedOpportunities()
      saveOpportunities(seed)
      return seed
    }
    const parsed = JSON.parse(raw) as Opportunity[]
    return Array.isArray(parsed) ? parsed : getSeedOpportunities()
  } catch {
    return getSeedOpportunities()
  }
}

function saveOpportunities(items: Opportunity[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export function nextPublicCode(items: Opportunity[]): string {
  const max = items.reduce((current, item) => {
    const suffix = item.publicCode.split('-').at(-1)
    const value = suffix ? Number(suffix) : 0
    return Math.max(current, Number.isFinite(value) ? value : 0)
  }, 0)
  return `OPP-2026-${String(max + 1).padStart(4, '0')}`
}

export interface ListOpportunitiesParams extends PipelineListFilters {}

export const pipelineRepo = {
  async listOpportunities(
    params: ListOpportunitiesParams = {}
  ): Promise<Opportunity[]> {
    const items = loadOpportunities()
    await delay(undefined)
    return filterOpportunities(items, params).sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
  },

  async getOpportunity(id: string): Promise<Opportunity | null> {
    const items = loadOpportunities()
    await delay(undefined)
    return items.find((item) => item.id === id) ?? null
  },

  async getKpis(): Promise<PipelineKpis> {
    const items = loadOpportunities()
    await delay(undefined)
    return computePipelineKpis(items, SEED_LIFECYCLE_ACCOUNTS, PIPELINE_AS_OF)
  },

  async searchClients(query: string): Promise<LinkedClient[]> {
    await delay(undefined)
    const q = query.trim().toLowerCase()
    if (!q) return [...SEED_CLIENTS]
    return SEED_CLIENTS.filter(
      (client) =>
        client.clientId.toLowerCase().includes(q) ||
        client.clientName.toLowerCase().includes(q) ||
        (client.contactName ?? '').toLowerCase().includes(q)
    ).map((client) => ({ ...client }))
  },

  async createOpportunity(input: CreateOpportunityInput): Promise<Opportunity> {
    const items = loadOpportunities()
    await delay(undefined)
    const now = new Date().toISOString()
    const opportunity: Opportunity = {
      id: crypto.randomUUID(),
      publicCode: nextPublicCode(items),
      title: input.title.trim(),
      companyName: input.companyName.trim(),
      contactName: input.contactName.trim(),
      email: input.email?.trim() || undefined,
      phone: input.phone?.trim() || undefined,
      stage: 'nuevo',
      source: input.source,
      ownerName: input.ownerName.trim(),
      estimatedValue: input.estimatedValue,
      currency: 'USD',
      notes: [],
      linkedClient: null,
      lossReason: null,
      lastActivityAt: now,
      createdAt: now,
      updatedAt: now,
    }
    items.unshift(opportunity)
    saveOpportunities(items)
    return opportunity
  },

  async moveStage(id: string, input: MoveStageInput): Promise<Opportunity> {
    const items = loadOpportunities()
    await delay(undefined)
    const index = items.findIndex((item) => item.id === id)
    if (index === -1) {
      throw new Error('Opportunity not found')
    }

    const current = items[index]
    if (!canTransitionTo(current.stage, input.stage)) {
      throw new Error(
        `Invalid stage transition from ${current.stage} to ${input.stage}`
      )
    }

    if (requiresLinkedClient(input.stage) && !input.linkedClient) {
      throw new Error('Debe vincular un cliente operativo para marcar ganado')
    }

    if (requiresLossReason(input.stage) && !input.lossReason?.trim()) {
      throw new Error('Debe indicar el motivo de pérdida')
    }

    const now = new Date().toISOString()
    const updated: Opportunity = {
      ...current,
      stage: input.stage,
      linkedClient:
        input.stage === 'ganado'
          ? (input.linkedClient ?? null)
          : input.stage === 'perdido'
            ? null
            : current.linkedClient,
      lossReason:
        input.stage === 'perdido' ? (input.lossReason?.trim() ?? null) : null,
      lastActivityAt: now,
      updatedAt: now,
    }

    items[index] = updated
    saveOpportunities(items)
    return updated
  },

  async addNote(
    id: string,
    input: AddOpportunityNoteInput
  ): Promise<Opportunity> {
    const body = input.body.trim()
    if (!body) {
      throw new Error('La nota no puede estar vacía')
    }

    const items = loadOpportunities()
    await delay(undefined)
    const index = items.findIndex((item) => item.id === id)
    if (index === -1) {
      throw new Error('Opportunity not found')
    }

    const now = new Date().toISOString()
    const note = {
      id: crypto.randomUUID(),
      authorName: 'Usuario Demo',
      body,
      createdAt: now,
    }

    const current = items[index]
    const updated: Opportunity = {
      ...current,
      notes: [...current.notes, note],
      lastActivityAt: now,
      updatedAt: now,
    }
    items[index] = updated
    saveOpportunities(items)
    return updated
  },
}
