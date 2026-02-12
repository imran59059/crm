export interface User {
    id: string
    email: string
    first_name?: string
    last_name?: string
    avatar?: string
    is_active: boolean
    last_login?: string
    created_at: string
    role_id?: string
    role_name?: string
    role?: string
    is_super_admin?: boolean
}

export interface Permission {
    id: string
    slug: string
    name: string
    description?: string
    category?: string
    source?: 'role' | 'custom_grant' | 'custom_revoke'
}

export interface UsersResponse {
    success: boolean
    count: number
    data: User[]
}

export interface UserResponse {
    success: boolean
    data: User
}

export interface PermissionsResponse {
    success: boolean
    data: Permission[]
    grouped?: Record<string, Permission[]>
}

export interface UserPermissionsResponse {
    success: boolean
    data: Permission[]
}

export interface AuditLog {
    id: string
    tenant_id: string
    user_id: string
    user_email?: string
    action: string
    entity_table?: string
    entity_id?: string
    old_values?: any
    new_values?: any
    created_at: string
}

export interface AuditLogsResponse {
    success: boolean
    count: number
    data: AuditLog[]
}

export interface Role {
    id: string
    name: string
    description?: string
    permission_count?: number
    user_count?: number
}

export interface RolesResponse {
    success: boolean
    data: Role[]
}
