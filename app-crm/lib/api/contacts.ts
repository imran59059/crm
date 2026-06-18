import { apiClient } from './client'
import type {
    Contact,
    ContactList,
    ContactsResponse,
    ContactResponse,
    ContactListsResponse,
    CreateContactInput,
    UpdateContactInput,
    CreateContactListInput,
} from '@/lib/types/contacts'

// Contact Lists
export const contactListsApi = {
    getAll: () => apiClient.get<ContactListsResponse>('/contacts/lists'),

    create: (data: CreateContactListInput) =>
        apiClient.post<{ success: boolean; data: ContactList }>('/contacts/lists', data),

    update: (id: string, data: Partial<CreateContactListInput>) =>
        apiClient.patch<{ success: boolean; data: ContactList }>(`/contacts/lists/${id}`, data),

    delete: (id: string) =>
        apiClient.delete<{ success: boolean; message: string }>(`/contacts/lists/${id}`),
}

// Contacts
export const contactsApi = {
    getStats: () => apiClient.get<{ success: boolean; data: { total_contacts: number; new_contacts: number } }>('/contacts/stats'),

    getAll: (params?: { list_id?: string; search?: string; status?: string; customer_id?: string }) => {
        const queryParams = new URLSearchParams()
        if (params?.list_id) queryParams.append('list_id', params.list_id)
        if (params?.search) queryParams.append('search', params.search)
        if (params?.status) queryParams.append('status', params.status)
        if (params?.customer_id) queryParams.append('customer_id', params.customer_id)

        const query = queryParams.toString()
        return apiClient.get<ContactsResponse>(`/contacts${query ? `?${query}` : ''}`)
    },

    getById: (id: string) => apiClient.get<ContactResponse>(`/contacts/${id}`),

    create: (data: CreateContactInput) =>
        apiClient.post<{ success: boolean; data: Contact }>('/contacts', data),

    update: (id: string, data: UpdateContactInput) =>
        apiClient.patch<{ success: boolean; data: Contact }>(`/contacts/${id}`, data),

    delete: (id: string) =>
        apiClient.delete<{ success: boolean; message: string }>(`/contacts/${id}`),
}
