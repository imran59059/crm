import { apiClient } from './client'
import type {
    User,
    UsersResponse,
    UserResponse,
    Permission,
    PermissionsResponse,
    UserPermissionsResponse,
    AuditLogsResponse,
    RolesResponse
} from '@/lib/types/users'

export const usersApi = {
    getAll: (params?: { search?: string; role_id?: string; is_active?: boolean; include_admins?: boolean }) => {
        const queryParams = new URLSearchParams()
        if (params?.search) queryParams.append('search', params.search)
        if (params?.role_id) queryParams.append('role_id', params.role_id)
        if (params?.is_active !== undefined) queryParams.append('is_active', String(params.is_active))
        if (params?.include_admins) queryParams.append('include_admins', 'true')

        const query = queryParams.toString()
        return apiClient.get<UsersResponse>(`/users${query ? `?${query}` : ''}`)
    },

    getById: (id: string) =>
        apiClient.get<UserResponse>(`/users/${id}`),

    create: (data: { email: string; password: string; first_name?: string; last_name?: string; role_id?: string }) =>
        apiClient.post<UserResponse>('/users', data),

    update: (id: string, data: Partial<User>) =>
        apiClient.put<UserResponse>(`/users/${id}`, data),

    updateStatus: (id: string, is_active: boolean) =>
        apiClient.patch<UserResponse>(`/users/${id}/status`, { is_active }),

    delete: (id: string) =>
        apiClient.delete(`/users/${id}`),

    updateRole: (id: string, role_id: string) =>
        apiClient.put<UserResponse>(`/users/${id}`, { role_id }),

    getAuditLogs: (userId: string, params?: { limit?: number; offset?: number }) => {
        const queryParams = new URLSearchParams()
        queryParams.append('user_id', userId)
        if (params?.limit) queryParams.append('limit', String(params.limit))
        if (params?.offset) queryParams.append('offset', String(params.offset))

        return apiClient.get(`/admin/audit-logs?${queryParams.toString()}`)
    },
}

export const permissionsApi = {
    getAll: () =>
        apiClient.get<PermissionsResponse>('/permissions'),

    getUserPermissions: (userId: string) =>
        apiClient.get<UserPermissionsResponse>(`/permissions/users/${userId}`),

    grantPermission: (userId: string, permission_slug: string) =>
        apiClient.post(`/permissions/users/${userId}/grant`, { permission_slug }),

    revokePermission: (userId: string, permission_slug: string) =>
        apiClient.post(`/permissions/users/${userId}/revoke`, { permission_slug }),
}

export const rolesApi = {
    getAll: () =>
        apiClient.get<RolesResponse>('/roles'),
}
