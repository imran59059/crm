export interface User {
    id: string | number
    email: string
    first_name?: string
    last_name?: string
    tenant_id: number
    tenant_name: string
    role: string
    permissions: string[]
    is_super_admin?: boolean
    is_platform_admin?: boolean
}

export interface AuthState {
    user: User | null
    token: string | null
    isAuthenticated: boolean
    isLoading: boolean
}

export interface LoginCredentials {
    email: string
    password: string
}

export interface LoginResponse {
    success: boolean
    message: string
    data: {
        token: string
        user: User
    }
}

// Permission slugs based on backend
export type Permission =
    | 'view_dashboard'
    | 'manage_users'
    | 'manage_roles'
    | 'manage_pipelines'
    | 'view_leads'
    | 'create_leads'
    | 'edit_leads'
    | 'delete_leads'
    | 'convert_leads'
    | 'view_deals'
    | 'create_deals'
    | 'edit_deals'
    | 'delete_deals'
    | 'view_contacts'
    | 'create_contacts'
    | 'edit_contacts'
    | 'delete_contacts'
    | 'view_customers'
    | 'create_customers'
    | 'edit_customers'
    | 'delete_customers'
    | 'view_campaigns'
    | 'create_campaigns'
    | 'edit_campaigns'
    | 'delete_campaigns'
    | 'view_tickets'
    | 'create_tickets'
    | 'edit_tickets'
    | 'delete_tickets'
    | 'view_audit_logs'
    | 'manage_products'
    | 'view_activities'
    | 'create_activities'
    | 'manage_workflows'
    | 'view_reports'
