// Lead Types
export interface Lead {
    id: string
    first_name: string
    last_name: string
    email: string
    phone?: string
    company_name?: string
    source?: string
    status: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost' | 'warm' | 'cold' | 'hot'
    owner_id: string
    owner_name?: string
    current_score?: number
    lead_quality?: 'hot' | 'warm' | 'cold'
    job_title?: string
    industry?: string
    company_size?: string
    annual_revenue?: string
    country?: string
    website?: string
    created_at: string
    updated_at: string
}

export interface CreateLeadInput {
    first_name: string
    last_name: string
    email: string
    phone?: string
    company_name?: string
    source?: string
    job_title?: string
    industry?: string
    company_size?: string
    annual_revenue?: string
    country?: string
    website?: string
    campaign_id?: string
    custom_values?: Record<string, any>
}

export interface UpdateLeadInput {
    first_name?: string
    last_name?: string
    email?: string
    phone?: string
    company_name?: string
    source?: string
    job_title?: string
    industry?: string
    company_size?: string
    annual_revenue?: string
    country?: string
    website?: string
    status?: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost'
}

export interface ConvertLeadInput {
    create_deal?: boolean
    list_id?: string
    conversion_note?: string
    status?: string
}

export interface LeadsResponse {
    success: boolean
    count: number
    data: Lead[]
}

export interface LeadResponse {
    success: boolean
    data: Lead
}

export interface ConvertLeadResponse {
    success: boolean
    message: string
    data: {
        contact_id: string
        company_id: string | null
        lead_id: string
    }
}
