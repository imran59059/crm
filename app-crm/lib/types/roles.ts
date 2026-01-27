// Role Types
export interface Role {
    id: string
    name: string
    description: string | null
    tenant_id: string
    user_count: number
    permission_count: number
    created_at: string
    updated_at: string
}

export interface RolePermission {
    id: string
    slug: string
    description: string
}

export interface RoleUser {
    id: string
    email: string
    first_name: string | null
    last_name: string | null
    is_active: boolean
    created_at: string
}

export interface CreateRoleData {
    name: string
    description?: string
}

export interface UpdateRoleData {
    name: string
    description?: string
}

export interface RoleResponse {
    success: boolean
    message?: string
    data: Role
}

export interface RolesResponse {
    success: boolean
    data: Role[]
}

export interface RolePermissionsResponse {
    success: boolean
    data: RolePermission[]
}

export interface RoleUsersResponse {
    success: boolean
    data: RoleUser[]
}
