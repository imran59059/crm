import { apiClient } from './client'
import type { Company, CompaniesResponse, CreateCompanyInput, UpdateCompanyInput } from '@/lib/types/companies'

export const companiesApi = {
    getAll: (params?: { search?: string }) => {
        const queryParams = new URLSearchParams()
        if (params?.search) queryParams.append('search', params.search)

        const query = queryParams.toString()
        return apiClient.get<CompaniesResponse>(`/companies${query ? `?${query}` : ''}`)
    },

    getIndustries: () =>
        apiClient.get<{ success: boolean; data: string[] }>('/companies/industries'),

    getById: (id: string) =>
        apiClient.get<{ success: boolean; data: Company }>(`/companies/${id}`),

    create: (data: CreateCompanyInput) =>
        apiClient.post<{ success: boolean; message: string; data: Company }>('/companies', data),

    update: (id: string, data: UpdateCompanyInput) =>
        apiClient.patch<{ success: boolean; message: string; data: Company }>(`/companies/${id}`, data),

    delete: (id: string) =>
        apiClient.delete<{ success: boolean; message: string }>(`/companies/${id}`),
}
