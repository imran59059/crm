import { apiClient } from './client';

export type LeadReportType = 'source-performance' | 'aging' | 'status-distribution' | 'trend' | 'summary' | 'lead-sources' | 'lead-owners' | 'funnel';

export interface LeadReportParams {
    type: LeadReportType;
    startDate?: string;
    endDate?: string;
    qualifiedStatus?: string;
    sources?: string[];
    owner?: string;
}

export const reportsApi = {
    getLeadsReport: async (params: LeadReportParams) => {
        const queryParams = new URLSearchParams();
        if (params.type) queryParams.append('type', params.type);
        if (params.startDate) queryParams.append('startDate', params.startDate);
        if (params.endDate) queryParams.append('endDate', params.endDate);
        if (params.qualifiedStatus) queryParams.append('qualifiedStatus', params.qualifiedStatus);
        if (params.sources && params.sources.length > 0) {
            params.sources.forEach(source => queryParams.append('sources', source));
        }
        if (params.owner) queryParams.append('owner', params.owner);

        return apiClient.get<any>(`/reports/leads?${queryParams.toString()}`);
    }
};
