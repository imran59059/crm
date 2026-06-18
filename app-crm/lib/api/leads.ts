import { apiClient } from './client'
import type {
    Lead,
    LeadsResponse,
    LeadResponse,
    CreateLeadInput,
    UpdateLeadInput,
    ConvertLeadInput,
    ConvertLeadResponse,
    LeadList,
} from '@/lib/types/leads'

export const leadsApi = {
    getAll: (params?: { status?: string; source?: string; search?: string; owner_id?: string; list_id?: string; page?: number; limit?: number; lead_quality?: string; sortBy?: string; sortOrder?: string }) => {
        const queryParams = new URLSearchParams()
        if (params?.status) queryParams.append('status', params.status)
        if (params?.source) queryParams.append('source', params.source)
        if (params?.search) queryParams.append('search', params.search)
        if (params?.owner_id) queryParams.append('owner_id', params.owner_id)
        if (params?.list_id) queryParams.append('list_id', params.list_id)
        if (params?.page) queryParams.append('page', params.page.toString())
        if (params?.limit) queryParams.append('limit', params.limit.toString())
        if (params?.lead_quality) queryParams.append('lead_quality', params.lead_quality)
        if (params?.sortBy) queryParams.append('sortBy', params.sortBy)
        if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder)

        const query = queryParams.toString()
        return apiClient.get<LeadsResponse>(`/leads${query ? `?${query}` : ''}`)
    },

    getById: (id: string) => apiClient.get<LeadResponse>(`/leads/${id}`),

    create: (data: CreateLeadInput) =>
        apiClient.post<{ success: boolean; data: { lead_id: string; first_name: string; last_name: string } }>('/leads', data),

    update: (id: string, data: UpdateLeadInput) =>
        apiClient.patch<LeadResponse>(`/leads/${id}`, data),

    updateStatus: (id: string, status: string, remarks?: string, sub_status?: string) =>
        apiClient.patch<{ success: boolean; message: string }>(`/leads/${id}/status`, { status, remarks, sub_status }),

    convert: (id: string, data: ConvertLeadInput) =>
        apiClient.post<ConvertLeadResponse>(`/leads/${id}/convert`, data),

    import: (leads: CreateLeadInput[]) =>
        apiClient.post<{ success: boolean; message: string; data: { count: number } }>('/leads/import', leads),

    bulkUpdateStatus: (leadIds: string[], status: string, remarks?: string) =>
        apiClient.patch<{ success: boolean; message: string }>('/leads/bulk-status', { lead_ids: leadIds, status, remarks }),

    bulkDelete: (leadIds: string[]) =>
        apiClient.post<{ success: boolean; message: string }>('/leads/bulk-delete', { lead_ids: leadIds }),

    bulkAssign: (leadIds: string[], ownerId: string | null) =>
        apiClient.patch<{ success: boolean; message: string }>('/leads/bulk-assign', { lead_ids: leadIds, owner_id: ownerId }),

    bulkAddToList: (leadIds: string[], listId: string) =>
        apiClient.post<{ success: boolean; message: string }>('/leads/bulk-list-add', { lead_ids: leadIds, list_id: listId }),

    getLeadLists: async () => {
        const response = await apiClient.get<{ success: boolean; data: any[] }>('/leads/lists')
        if (response.success && Array.isArray(response.data)) {
            response.data = response.data.map(list => ({
                ...list,
                member_count: list.lead_count !== undefined ? Number(list.lead_count) : (list.member_count || 0)
            }))
        }
        return response as any as { success: boolean; data: LeadList[] }
    },

    createLeadList: (data: { name: string; description?: string }) =>
        apiClient.post<{ success: boolean; data: LeadList }>('/leads/lists', data),

    updateLeadList: (id: string, name: string, description?: string) =>
        apiClient.put<{ success: boolean; data: LeadList }>(`/leads/lists/${id}`, { name, description }),

    deleteLeadList: (id: string) =>
        apiClient.delete<{ success: boolean; message?: string }>(`/leads/lists/${id}`),
}
