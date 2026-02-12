// Contact Types
export interface Contact {
    id: string
    first_name: string
    last_name: string
    email: string
    phone?: string
    position?: string
    is_vip: boolean
    company_id?: string
    company_name?: string
    owner_name?: string
    list_ids?: string[]
    created_at: string
    updated_at: string
}

export interface ContactList {
    id: string
    name: string
    description?: string
    member_count: number
    created_at: string
    first_name?: string
    last_name?: string
}

export interface CreateContactInput {
    first_name: string
    last_name: string
    email: string
    phone?: string
    position?: string
    company_id?: string
    is_vip?: boolean
    list_ids?: string[]
}

export interface UpdateContactInput {
    first_name?: string
    last_name?: string
    email?: string
    phone?: string
    position?: string
    company_id?: string
    is_vip?: boolean
    list_ids?: string[]
}

export interface CreateContactListInput {
    name: string
    description?: string
}

export interface ContactsResponse {
    success: boolean
    count: number
    data: Contact[]
}

export interface ContactResponse {
    success: boolean
    data: Contact
}

export interface ContactListsResponse {
    success: boolean
    count: number
    data: ContactList[]
}
