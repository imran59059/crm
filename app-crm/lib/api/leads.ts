import { apiClient } from './client'
import type {
    Lead,
    LeadsResponse,
    LeadResponse,
    CreateLeadInput,
    UpdateLeadInput,
    ConvertLeadInput,
    ConvertLeadResponse,
} from '@/lib/types/leads'

export const leadsApi = {
    getAll: (params?: { status?: string; source?: string; search?: string; owner_id?: string }) => {
        const queryParams = new URLSearchParams()
        if (params?.status) queryParams.append('status', params.status)
        if (params?.source) queryParams.append('source', params.source)
        if (params?.search) queryParams.append('search', params.search)
        if (params?.owner_id) queryParams.append('owner_id', params.owner_id)

        const query = queryParams.toString()
        return apiClient.get<LeadsResponse>(`/leads${query ? `?${query}` : ''}`)
    },

    getById: (id: string) => apiClient.get<LeadResponse>(`/leads/${id}`),

    create: (data: CreateLeadInput) =>
        apiClient.post<{ success: boolean; data: { lead_id: string; first_name: string; last_name: string } }>('/leads', data),

    updateStatus: (id: string, status: string, remarks?: string) =>
        apiClient.patch<{ success: boolean; message: string }>(`/leads/${id}/status`, { status, remarks }),

    convert: (id: string, data: ConvertLeadInput) =>
        apiClient.post<ConvertLeadResponse>(`/leads/${id}/convert`, data),

    import: (leads: CreateLeadInput[]) =>
        apiClient.post<{ success: boolean; message: string; data: { count: number } }>('/leads/import', leads),

    bulkUpdateStatus: (leadIds: string[], status: string, remarks?: string) =>
        apiClient.patch<{ success: boolean; message: string }>('/leads/bulk-status', { lead_ids: leadIds, status, remarks }),

    bulkDelete: (leadIds: string[]) =>
        apiClient.post<{ success: boolean; message: string }>('/leads/bulk-delete', { lead_ids: leadIds }),

    getLeadLists: () => apiClient.get<{ success: boolean; data: any[] }>('/leads/lists'),
}
