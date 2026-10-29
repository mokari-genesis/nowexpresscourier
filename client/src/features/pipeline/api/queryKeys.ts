import type { ListOpportunitiesParams } from './pipelineRepo'

export const pipelineKeys = {
  all: ['pipeline'] as const,
  lists: () => [...pipelineKeys.all, 'list'] as const,
  list: (params: ListOpportunitiesParams) =>
    [...pipelineKeys.lists(), params] as const,
  details: () => [...pipelineKeys.all, 'detail'] as const,
  detail: (id: string) => [...pipelineKeys.details(), id] as const,
  kpis: () => [...pipelineKeys.all, 'kpis'] as const,
  clientSearch: (query: string) =>
    [...pipelineKeys.all, 'clients', query] as const,
}
