import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type {
  AddOpportunityNoteInput,
  CreateOpportunityInput,
  MoveStageInput,
} from '../types'
import { type ListOpportunitiesParams, pipelineRepo } from './pipelineRepo'
import { pipelineKeys } from './queryKeys'

export function useOpportunitiesQuery(params: ListOpportunitiesParams = {}) {
  return useQuery({
    queryKey: pipelineKeys.list(params),
    queryFn: () => pipelineRepo.listOpportunities(params),
  })
}

export function useOpportunityQuery(id: string) {
  return useQuery({
    queryKey: pipelineKeys.detail(id),
    queryFn: () => pipelineRepo.getOpportunity(id),
    enabled: !!id,
  })
}

export function usePipelineKpisQuery() {
  return useQuery({
    queryKey: pipelineKeys.kpis(),
    queryFn: () => pipelineRepo.getKpis(),
  })
}

export function useClientSearchQuery(query: string, enabled: boolean) {
  return useQuery({
    queryKey: pipelineKeys.clientSearch(query),
    queryFn: () => pipelineRepo.searchClients(query),
    enabled,
  })
}

export function useCreateOpportunityMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateOpportunityInput) =>
      pipelineRepo.createOpportunity(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pipelineKeys.lists() })
      queryClient.invalidateQueries({ queryKey: pipelineKeys.kpis() })
    },
  })
}

export function useMoveOpportunityStageMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: MoveStageInput }) =>
      pipelineRepo.moveStage(id, input),
    onSuccess: (opportunity) => {
      queryClient.invalidateQueries({ queryKey: pipelineKeys.lists() })
      queryClient.invalidateQueries({ queryKey: pipelineKeys.kpis() })
      queryClient.setQueryData(pipelineKeys.detail(opportunity.id), opportunity)
    },
  })
}

export function useAddOpportunityNoteMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string
      input: AddOpportunityNoteInput
    }) => pipelineRepo.addNote(id, input),
    onSuccess: (opportunity) => {
      queryClient.invalidateQueries({ queryKey: pipelineKeys.lists() })
      queryClient.setQueryData(pipelineKeys.detail(opportunity.id), opportunity)
    },
  })
}
