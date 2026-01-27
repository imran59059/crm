import { apiClient } from './client'
import type {
    Role,
    RolePermission,
    RoleUser,
    CreateRoleData,
    UpdateRoleData,
    RoleResponse,
    RolesResponse,
    RolePermissionsResponse,
    RoleUsersResponse
} from '../types/roles'

export const rolesApi = {
    // Get all roles
    getAll: async (): Promise<RolesResponse> => {
        return apiClient.get('/roles')
    },

    // Get role by ID
    getById: async (id: string): Promise<RoleResponse> => {
        return apiClient.get(`/roles/${id}`)
    },

    // Create new role
    create: async (data: CreateRoleData): Promise<RoleResponse> => {
        return apiClient.post('/roles', data)
    },

    // Update role
    update: async (id: string, data: UpdateRoleData): Promise<RoleResponse> => {
        return apiClient.put(`/roles/${id}`, data)
    },

    // Delete role
    delete: async (id: string): Promise<{ success: boolean; message: string }> => {
        return apiClient.delete(`/roles/${id}`)
    },

    // Get role permissions
    getPermissions: async (id: string): Promise<RolePermissionsResponse> => {
        return apiClient.get(`/roles/${id}/permissions`)
    },

    // Assign permission to role
    assignPermission: async (id: string, permissionSlug: string): Promise<{ success: boolean; message: string }> => {
        return apiClient.post(`/roles/${id}/permissions`, { permission_slug: permissionSlug })
    },

    // Revoke permission from role
    revokePermission: async (id: string, permissionSlug: string): Promise<{ success: boolean; message: string }> => {
        return apiClient.delete(`/roles/${id}/permissions/${permissionSlug}`)
    },

    // Get users with this role
    getUsers: async (id: string): Promise<RoleUsersResponse> => {
        return apiClient.get(`/roles/${id}/users`)
    }
}
