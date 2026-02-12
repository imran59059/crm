import { apiClient } from "./client";

export interface LeadStatus {
    id: string;
    tenant_id: string | null;
    label: string;
    value: string;
    color: string;
    category?: 'OPEN' | 'WORKING' | 'DISQUALIFIED' | 'CONVERTED' | 'ON_HOLD_NURTURING' | 'UNQUALIFIED';
    order_index: number;
    is_active: boolean;
    is_global: boolean;
    original_label?: string;
    original_color?: string;
}

export const statusApi = {
    getStatuses: () => apiClient.get<{ data: LeadStatus[] }>("/statuses"),

    createStatus: (data: Partial<LeadStatus>) =>
        apiClient.post<{ data: LeadStatus }>("/statuses", data),

    updateStatus: (id: string, data: Partial<LeadStatus>) =>
        apiClient.put<{ message: string }>(`/statuses/${id}`, data),

    deleteStatus: (id: string) =>
        apiClient.delete<{ message: string }>(`/statuses/${id}`)
};
