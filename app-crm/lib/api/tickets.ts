import { apiClient } from './client'
import type {
    TicketsResponse,
    TicketResponse,
    CreateTicketInput,
    UpdateTicketInput,
} from '@/lib/types/tickets'

export const ticketsApi = {
    getAll: () => {
        return apiClient.get<TicketsResponse>(`/support/tickets`)
    },

    getById: (id: string) => apiClient.get<TicketResponse>(`/support/tickets/${id}`),

    create: (data: CreateTicketInput) =>
        apiClient.post<{ success: boolean; message: string; data: any }>('/support/tickets', data),

    update: (id: string, data: UpdateTicketInput) =>
        apiClient.patch<{ success: boolean; message: string }>(`/support/tickets/${id}`, data),

    getActivities: (id: string) =>
        apiClient.get<{ success: boolean; data: any[] }>(`/support/tickets/${id}/activities`),

    delete: (id: string) =>
        apiClient.delete<{ success: boolean; message: string }>(`/support/tickets/${id}`),
}
