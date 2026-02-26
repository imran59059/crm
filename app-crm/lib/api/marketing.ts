import { apiClient } from './client'
import type {
    CampaignsResponse,
    CampaignResponse,
    CreateCampaignInput,
    UpdateCampaignInput
} from '@/lib/types/marketing'

export const marketingApi = {
    getCampaigns: () => apiClient.get<CampaignsResponse>('/marketing/campaigns'),

    getCampaignById: (id: string) => apiClient.get<CampaignResponse>(`/marketing/campaigns/${id}`),

    createCampaign: (data: CreateCampaignInput) =>
        apiClient.post<CampaignResponse>('/marketing/campaigns', data),

    updateCampaign: (id: string, data: UpdateCampaignInput) =>
        apiClient.put<CampaignResponse>(`/marketing/campaigns/${id}`, data),

    deleteCampaign: (id: string) =>
        apiClient.delete<{ success: boolean; message: string }>(`/marketing/campaigns/${id}`),

    getCampaignTargets: (id: string) =>
        apiClient.get<{ success: boolean; data: any[] }>(`/marketing/campaigns/${id}/targets`),

    getTargetOptions: () =>
        apiClient.get<{ success: boolean; data: { contactLists: any[]; leadSegments: any[] } }>('/marketing/target-options'),

    addCampaignTarget: (id: string, target_id: string | null, target_type: string, target_value?: string) =>
        apiClient.post<{ success: boolean; data: any }>(`/marketing/campaigns/${id}/targets`, { target_id, target_type, target_value }),

    bulkAddCampaignTargets: (id: string, targets: any[]) =>
        apiClient.post<{ success: boolean; message: string }>(`/marketing/campaigns/${id}/bulk-targets`, { targets }),

    removeCampaignTarget: (campaign_id: string, record_id: string) =>
        apiClient.delete<{ success: boolean; message: string }>(`/marketing/campaigns/${campaign_id}/targets/${record_id}`),
}
