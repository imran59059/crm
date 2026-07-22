import { apiClient } from '@/lib/api/client'
import type { Tenant } from '@/lib/types/tenant'

export const tenantsApi = {
  getAll: async () => {
    return apiClient.get<{ success: boolean; data: Tenant[] }>('/tenants')
  }
}
