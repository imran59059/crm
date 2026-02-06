import { apiClient } from './client'

export interface AuditLog {
    id: string
    tenant_id: string
    user_id: string
    action: string
    entity_table: string
    entity_id: string
    old_values: any
    new_values: any
    ip_address: string
    user_agent: string
    created_at: string
    user_name: string
    user_email: string
}

export interface AuditLogsResponse {
    success: boolean
    data: AuditLog[]
    count: number
}

export const auditApi = {
    getAll: (params?: {
        action?: string
        entity_table?: string
        user_id?: string
        start_date?: string
        end_date?: string
        search?: string
        limit?: number
        offset?: number
    }) => {
        const queryParams = new URLSearchParams()
        if (params?.action) queryParams.append('action', params.action)
        if (params?.entity_table) queryParams.append('entity_table', params.entity_table)
        if (params?.user_id) queryParams.append('user_id', params.user_id)
        if (params?.start_date) queryParams.append('start_date', params.start_date)
        if (params?.end_date) queryParams.append('end_date', params.end_date)
        if (params?.search) queryParams.append('search', params.search)
        if (params?.limit) queryParams.append('limit', params.limit.toString())
        if (params?.offset) queryParams.append('offset', params.offset.toString())

        const query = queryParams.toString()
        return apiClient.get<AuditLogsResponse>(`/audit${query ? `?${query}` : ''}`)
    }
}
