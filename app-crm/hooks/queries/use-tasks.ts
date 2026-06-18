import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { tasksApi, type Task } from "@/lib/api/tasks"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"

export function useTasks(filters?: Parameters<typeof tasksApi.getTasks>[0]) {
  return useQuery({
    queryKey: queryKeys.tasks.list(filters || {}),
    queryFn: async () => {
      const response = await tasksApi.getTasks(filters)
      // The API returns { success: true, count: X, data: Task[] }
      return response.data || []
    },
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Task>) => tasksApi.createTask(data),
    onSuccess: (response: any) => {
      if (response && response.success !== false) {
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })
        toast.success("Task created successfully")
      } else {
        toast.error("Failed to create task")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating task")
    },
  })
}

export function useUpdateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Task> }) =>
      tasksApi.updateTask(id, data),
    onSuccess: (response: any) => {
      if (response && response.success !== false) {
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })
        // We don't necessarily need a toast for status toggle unless it's a big update
      } else {
        toast.error("Failed to update task")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating task")
    },
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => tasksApi.deleteTask(id),
    onSuccess: (response: any) => {
      if (response && response.success !== false) {
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })
        toast.success("Task deleted successfully")
      } else {
        toast.error("Failed to delete task")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting task")
    },
  })
}
