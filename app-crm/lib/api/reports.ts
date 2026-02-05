import { apiClient } from './client';

export type LeadReportType = 'source-performance' | 'aging' | 'status-distribution' | 'trend' | 'summary' | 'lead-sources' | 'lead-owners' | 'funnel' | 'funnel-trend' | 'conversion-performance' | 'conversion-trend' | 'aging-performance' | 'aging-stale' | 'aging-trend' | 'operational-summary' | 'mql-sql-summary' | 'team-performance';

export interface LeadReportParams {
    type: LeadReportType;
    startDate?: string;
    endDate?: string;
    qualifiedStatus?: string;
    sources?: string[];
    owner?: string | string[];
    status?: string[];
    dateRange?: string;
    agents?: string[];
    teams?: string[];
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

        if (params.owner) {
            if (Array.isArray(params.owner)) {
                params.owner.forEach(o => queryParams.append('owner', o));
            } else {
                queryParams.append('owner', params.owner);
            }
        }

        if (params.status && params.status.length > 0) {
            params.status.forEach(s => queryParams.append('status', s));
        }

        return apiClient.get<any>(`/reports/leads?${queryParams.toString()}`);
    }
};
