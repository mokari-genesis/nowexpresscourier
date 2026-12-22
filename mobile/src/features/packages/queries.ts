import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  getTodayCount,
  listManifests,
  listRecentPackages,
  readPackagePhotos,
  readScale,
  registerPackage,
  searchCustomers,
} from './api'

export const packageKeys = {
  manifests: ['manifests'] as const,
  recent: (manifestId: string, limit: number) =>
    ['packages', 'recent', manifestId, limit] as const,
  todayCount: ['packages', 'today-count'] as const,
  customers: (query: string) => ['customers', query] as const,
}

export function useManifests() {
  return useQuery({ queryKey: packageKeys.manifests, queryFn: listManifests })
}

export function useRecentPackages(manifestId: string, limit: number) {
  return useQuery({
    queryKey: packageKeys.recent(manifestId, limit),
    queryFn: () => listRecentPackages(manifestId, limit),
  })
}

export function useTodayCount() {
  return useQuery({ queryKey: packageKeys.todayCount, queryFn: getTodayCount })
}

export function useCustomerSearch(query: string) {
  return useQuery({
    queryKey: packageKeys.customers(query.trim()),
    queryFn: () => searchCustomers(query.trim()),
    placeholderData: keepPreviousData,
  })
}

export function useReadScale() {
  return useMutation({
    mutationFn: (input: { photoUri: string | null; labelWeightLb?: string }) =>
      readScale(input.photoUri, { labelWeightLb: input.labelWeightLb }),
  })
}

export function useReadPackagePhotos() {
  return useMutation({ mutationFn: readPackagePhotos })
}

export function useRegisterPackage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: registerPackage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: packageKeys.manifests })
      queryClient.invalidateQueries({ queryKey: ['packages'] })
    },
  })
}
