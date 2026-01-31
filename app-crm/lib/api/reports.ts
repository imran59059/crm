import { apiClient } from './client';

export type LeadReportType = 'source-performance' | 'aging' | 'status-distribution' | 'trend' | 'summary';

export interface LeadReportParams {
    type: LeadReportType;
    startDate?: string;
    endDate?: string;
}

export const reportsApi = {
    getLeadsReport: async (params: LeadReportParams) => {
        const queryParams = new URLSearchParams();
        if (params.type) queryParams.append('type', params.type);
        if (params.startDate) queryParams.append('startDate', params.startDate);
        if (params.endDate) queryParams.append('endDate', params.endDate);

        return apiClient.get<any>(`/reports/leads?${queryParams.toString()}`);
    }
};
