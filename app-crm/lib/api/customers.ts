import { apiClient } from './client'
import type { Customer, CustomersResponse, CreateCustomerInput, UpdateCustomerInput } from '@/lib/types/customers'

export const customersApi = {
    getAll: (params?: { search?: string }) => {
        const queryParams = new URLSearchParams()
        if (params?.search) queryParams.append('search', params.search)

        const query = queryParams.toString()
        return apiClient.get<CustomersResponse>(`/customers${query ? `?${query}` : ''}`)
    },

    getIndustries: () =>
        apiClient.get<{ success: boolean; data: string[] }>('/customers/industries'),

    getById: (id: string) =>
        apiClient.get<{ success: boolean; data: Customer }>(`/customers/${id}`),

    create: (data: CreateCustomerInput) =>
        apiClient.post<{ success: boolean; message: string; data: Customer }>('/customers', data),

    update: (id: string, data: UpdateCustomerInput) =>
        apiClient.patch<{ success: boolean; message: string; data: Customer }>(`/customers/${id}`, data),

    delete: (id: string) =>
        apiClient.delete<{ success: boolean; message: string }>('/customers/${id}'),
}
