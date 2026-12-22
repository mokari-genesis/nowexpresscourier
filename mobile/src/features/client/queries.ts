import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useClientSession } from '@/features/auth/session-provider'

import {
  attachPackageDocument,
  createPreAlert,
  getClientPackage,
  getClientProfile,
  listClientPackages,
  updateClientProfile,
} from './api'
import type {
  AttachedFile,
  ClientProfileUpdate,
  DocumentKind,
  PreAlertInput,
} from './types'

export const clientKeys = {
  all: (clientId: string) => ['client', clientId] as const,
  profile: (clientId: string) => ['client', clientId, 'profile'] as const,
  packages: (clientId: string) => ['client', clientId, 'packages'] as const,
  package: (clientId: string, packageId: string) =>
    ['client', clientId, 'packages', packageId] as const,
}

export function useClientProfile() {
  const { clientId } = useClientSession()
  return useQuery({
    queryKey: clientKeys.profile(clientId),
    queryFn: () => getClientProfile(clientId),
  })
}

export function useUpdateClientProfile() {
  const { clientId } = useClientSession()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (update: ClientProfileUpdate) => updateClientProfile(clientId, update),
    onSuccess: profile => queryClient.setQueryData(clientKeys.profile(clientId), profile),
  })
}

export function useClientPackages() {
  const { clientId } = useClientSession()
  return useQuery({
    queryKey: clientKeys.packages(clientId),
    queryFn: () => listClientPackages(clientId),
  })
}

export function useClientPackage(packageId: string) {
  const { clientId } = useClientSession()
  return useQuery({
    queryKey: clientKeys.package(clientId, packageId),
    queryFn: () => getClientPackage(clientId, packageId),
  })
}

export function useCreatePreAlert() {
  const { clientId } = useClientSession()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PreAlertInput) => createPreAlert(clientId, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: clientKeys.packages(clientId) }),
  })
}

export function useAttachPackageDocument(packageId: string) {
  const { clientId } = useClientSession()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ kind, file }: { kind: DocumentKind; file: AttachedFile | null }) =>
      attachPackageDocument(clientId, packageId, kind, file),
    onSuccess: updated => {
      queryClient.setQueryData(clientKeys.package(clientId, packageId), updated)
      queryClient.invalidateQueries({
        queryKey: clientKeys.packages(clientId),
        exact: true,
      })
    },
  })
}
