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
  })
}

export function useTicket(id: string) {
  return useQuery({
    queryKey: queryKeys.tickets.detail(id),
    queryFn: async () => {
      const response = await ticketsApi.getById(id)
      return response.data
    },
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
