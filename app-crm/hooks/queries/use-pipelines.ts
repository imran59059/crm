import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { pipelinesApi } from "@/lib/api/deals"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"

export function usePipelines() {
  return useQuery({
    queryKey: queryKeys.pipelines.all,
    queryFn: async () => {
      const response = await pipelinesApi.getAll()
      return response.data
    },
  })
}

export function useCreatePipeline() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Parameters<typeof pipelinesApi.createPipeline>[0]) => pipelinesApi.createPipeline(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pipelines.all })
        toast.success("Pipeline created successfully")
      } else {
        toast.error("Failed to create pipeline")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating pipeline")
    },
  })
}

export function useUpdatePipeline() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof pipelinesApi.updatePipeline>[1] }) =>
      pipelinesApi.updatePipeline(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pipelines.all })
        toast.success("Pipeline updated successfully")
      } else {
        toast.error("Failed to update pipeline")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating pipeline")
    },
  })
}

export function useCreateStage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ pipelineId, data }: { pipelineId: string; data: Parameters<typeof pipelinesApi.createStage>[1] }) =>
      pipelinesApi.createStage(pipelineId, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pipelines.all })
        toast.success("Stage created successfully")
      } else {
        toast.error("Failed to create stage")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating stage")
    },
  })
}

export function useUpdateStage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof pipelinesApi.updateStage>[1] }) =>
      pipelinesApi.updateStage(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pipelines.all })
        toast.success("Stage updated successfully")
      } else {
        toast.error("Failed to update stage")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating stage")
    },
  })
}

export function useDeleteStage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => pipelinesApi.deleteStage(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.pipelines.all })
        toast.success(response.message || "Stage deleted successfully")
      } else {
        toast.error("Failed to delete stage")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting stage")
    },
  })
}
