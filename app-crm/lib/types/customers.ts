// Customer Types
export interface Customer {
    id: string
    name: string
    industry?: string
    employees?: number
    website?: string
    revenue?: number
    address?: string
    city?: string
    country?: string
    owner_id?: string
    owner_name?: string
    contact_count?: number
    created_at: string
    updated_at: string
}

export interface CreateCustomerInput {
    name: string
    industry?: string
    employees?: number
    website?: string
    revenue?: number
    address?: string
    city?: string
    country?: string
}

export interface UpdateCustomerInput {
    name?: string
    industry?: string
    employees?: number
    website?: string
    revenue?: number
    address?: string
    city?: string
    country?: string
}

export interface CustomersResponse {
    success: boolean
    count: number
    data: Customer[]
}
