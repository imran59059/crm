import { apiClient } from './client';

export type LeadReportType = 'source-performance' | 'aging' | 'status-distribution' | 'trend' | 'summary' | 'lead-sources' | 'lead-owners' | 'funnel' | 'funnel-trend' | 'conversion-performance' | 'conversion-trend' | 'aging-performance' | 'aging-stale' | 'aging-trend' | 'operational-summary' | 'mql-sql-summary' | 'team-performance' | 'revenue-tracking' | 'company-aging' | 'company-owners' | 'company-industries' | 'customer-aging' | 'customer-owners' | 'customer-industries' | 'customer-portfolio';

export interface LeadReportParams {
    type: LeadReportType;
    startDate?: string;
    endDate?: string;
    qualifiedStatus?: string;
    sources?: string[];
    owner?: string | string[];
    status?: string | string[];
    dateRange?: string;
    agents?: string[];
    teams?: string[];
    pipelineId?: string;
    industries?: string[];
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

        if (params.status) {
            if (Array.isArray(params.status)) {
                params.status.forEach(s => queryParams.append('status', s));
            } else {
                queryParams.append('status', params.status);
            }
        }

        return apiClient.get<any>(`/reports/leads?${queryParams.toString()}`);
    },

    getSalesReport: async (params: LeadReportParams) => {
        const queryParams = new URLSearchParams();
        if (params.type) queryParams.append('type', params.type);
        if (params.startDate) queryParams.append('startDate', params.startDate);
        if (params.endDate) queryParams.append('endDate', params.endDate);
        if (params.pipelineId) queryParams.append('pipelineId', params.pipelineId);

        if (params.owner) {
            if (Array.isArray(params.owner)) {
                params.owner.forEach(o => queryParams.append('owner', o));
            } else {
                queryParams.append('owner', params.owner);
            }
        }

        if (params.industries && params.industries.length > 0) {
            params.industries.forEach(i => queryParams.append('industries', i));
        }

        return apiClient.get<any>(`/reports/sales?${queryParams.toString()}`);
    }
};
