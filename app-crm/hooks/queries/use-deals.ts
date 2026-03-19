import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { dealsApi } from "@/lib/api/deals"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"

export function useDeals(pipelineId?: string, ownerIds?: string) {
  return useQuery({
    queryKey: queryKeys.deals.list({ pipelineId, ownerIds }),
    queryFn: async () => {
      const response = await dealsApi.getAll(pipelineId, ownerIds)
      return response.data
    },
  })
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: queryKeys.deals.detail(id),
    queryFn: async () => {
      const response = await dealsApi.getById(id)
      return response.data
    },
    enabled: !!id,
  })
}

export function useCreateDeal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Parameters<typeof dealsApi.create>[0]) => dealsApi.create(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.deals.all })
        toast.success("Deal created successfully")
      } else {
        toast.error("Failed to create deal")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating deal")
    },
  })
}

export function useUpdateDeal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof dealsApi.update>[1] }) =>
      dealsApi.update(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.deals.all })
        toast.success("Deal updated successfully")
      } else {
        toast.error("Failed to update deal")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating deal")
    },
  })
}

export function useUpdateDealStage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, stageId }: { id: string; stageId: string }) =>
      dealsApi.updateStage(id, stageId),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.deals.all })
      } else {
        toast.error("Failed to update deal stage")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating deal stage")
    },
  })
}

export function useDeleteDeal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => dealsApi.delete(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.deals.all })
        toast.success(response.message || "Deal deleted successfully")
      } else {
        toast.error("Failed to delete deal")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting deal")
    },
  })
}

export function useDealOwners() {
  return useQuery({
    queryKey: [...queryKeys.deals.all, 'owners'] as const,
    queryFn: async () => {
      const response = await dealsApi.getOwners()
      return response.data
    },
  })
}
