import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ticketsApi } from "@/lib/api/tickets"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"
import type { CreateTicketInput, UpdateTicketInput } from "@/lib/types/tickets"

export function useTickets() {
  return useQuery({
    queryKey: queryKeys.tickets.lists(),
    queryFn: async () => {
      const response = await ticketsApi.getAll()
      return response.data
    },
    staleTime: 60 * 1000, // 1 minute
  })
}

export function useTicket(id: string) {
  return useQuery({
    queryKey: queryKeys.tickets.detail(id),
    queryFn: async () => {
      const response = await ticketsApi.getById(id)
      return response.data
    },
    staleTime: 60 * 1000, // 1 minute
    enabled: !!id,
  })
}

export function useCreateTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateTicketInput) => ticketsApi.create(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.tickets.lists() })
        toast.success("Ticket created successfully")
      } else {
        toast.error(response.message || "Failed to create ticket")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating the ticket")
    },
  })
}

export function useUpdateTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTicketInput }) =>
      ticketsApi.update(id, data),
    onSuccess: (response, variables) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.tickets.detail(variables.id) })
        // Also invalidate activities
        queryClient.invalidateQueries({ queryKey: [...queryKeys.tickets.detail(variables.id), 'activities'] })
        toast.success("Ticket updated successfully")
      } else {
        toast.error("Failed to update ticket")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating the ticket")
    },
  })
}

export function useTicketActivities(ticketId: string) {
  return useQuery({
    queryKey: [...queryKeys.tickets.detail(ticketId), 'activities'],
    queryFn: async () => {
      const response = await ticketsApi.getActivities(ticketId)
      return response.data || []
    },
    enabled: !!ticketId,
  })
}

export function useDeleteTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => ticketsApi.delete(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.tickets.lists() })
        toast.success("Ticket deleted successfully")
      } else {
        toast.error(response.message || "Failed to delete ticket")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting the ticket")
    },
  })
}
