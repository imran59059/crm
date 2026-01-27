// Company Types
export interface Company {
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

export interface CreateCompanyInput {
    name: string
    industry?: string
    employees?: number
    website?: string
    revenue?: number
    address?: string
    city?: string
    country?: string
}

export interface UpdateCompanyInput {
    name?: string
    industry?: string
    employees?: number
    website?: string
    revenue?: number
    address?: string
    city?: string
    country?: string
}

export interface CompaniesResponse {
    success: boolean
    count: number
    data: Company[]
}
