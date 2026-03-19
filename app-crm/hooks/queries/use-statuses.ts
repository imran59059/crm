import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { statusApi } from "@/lib/api/statuses"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"
import type { LeadStatus } from "@/lib/api/statuses"

export function useStatuses() {
  return useQuery({
    queryKey: queryKeys.statuses.all,
    queryFn: async () => {
      const response = await statusApi.getStatuses()
      return response.data
    },
    staleTime: 5 * 60 * 1000, // 5 minutes    
  })
}

export function useCreateStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<LeadStatus>) => statusApi.createStatus(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.statuses.all })
      toast.success("Status created successfully")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create status")
    },
  })
}

export function useUpdateStatusDefinition() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<LeadStatus> }) =>
      statusApi.updateStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.statuses.all })
      toast.success("Status updated successfully")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update status")
    },
  })
}

export function useDeleteStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => statusApi.deleteStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.statuses.all })
      toast.success("Status deleted successfully")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete status")
    },
  })
}
