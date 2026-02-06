import { apiClient } from './client';

// Types
export interface Deal {
    id: string;
    title: string;
    company: string;
    amount: number;
    currency?: string;
    owner: string;
    avatar: string;
    dueDate: string | null;
    priority: 'high' | 'medium' | 'low';
    status: string;
    stageName?: string;
}

export interface Pipeline {
    id: string;
    name: string;
    is_default: boolean;
    stages: PipelineStage[];
}

export interface PipelineStage {
    id: string;
    name: string;
    position: number;
    winProbability?: number;
    category: 'Open' | 'Closed Won' | 'Closed Lost';
}

// API Functions
export const dealsApi = {
    // Get all deals grouped by stage
    getAll: async (pipelineId?: string) => {
        const url = pipelineId ? `/sales/deals?pipeline_id=${pipelineId}` : '/sales/deals';
        return apiClient.get<{ success: boolean; data: Record<string, Deal[]> }>(url);
    },

    // Get single deal by ID
    getById: async (id: string) => {
        return apiClient.get<{ success: boolean; data: any }>(`/sales/deals/${id}`);
    },

    // Create new deal
    create: async (data: {
        title: string;
        amount?: number;
        contact_id?: string;
        company_id?: string;
        pipeline_id: string;
        stage_id: string;
        expected_close_date?: string;
    }) => {
        return apiClient.post<{ success: boolean; data: any }>('/sales/deals', data);
    },

    // Update deal
    update: async (id: string, data: {
        title?: string;
        amount?: number;
        priority?: 'low' | 'medium' | 'high';
        expected_close_date?: string;
        contact_id?: string;
        company_id?: string;
    }) => {
        return apiClient.put<{ success: boolean; data: any }>(`/sales/deals/${id}`, data);
    },

    // Delete deal
    delete: async (id: string) => {
        return apiClient.delete<{ success: boolean; message: string }>(`/sales/deals/${id}`);
    },

    // Update deal stage (for drag & drop)
    updateStage: async (id: string, stageId: string) => {
        return apiClient.patch<{ success: boolean; message: string }>(
            `/sales/deals/${id}/stage`,
            { new_stage_id: stageId }
        );
    },
};

export const pipelinesApi = {
    // Get all pipelines with stages
    getAll: async () => {
        return apiClient.get<{ success: boolean; data: Pipeline[] }>('/sales/pipelines');
    },

    // Create a new pipeline
    createPipeline: async (data: { name: string; is_default?: boolean }) => {
        return apiClient.post<{ success: boolean; data: Pipeline }>(
            '/sales/pipelines',
            data
        );
    },

    // Update pipeline
    updatePipeline: async (pipelineId: string, data: { name?: string; is_default?: boolean }) => {
        return apiClient.put<{ success: boolean; data: Pipeline }>(
            `/sales/pipelines/${pipelineId}`,
            data
        );
    },

    // Create new stage in pipeline
    createStage: async (pipelineId: string, data: {
        name: string;
        position?: number;
        win_probability?: number;
        stage_category?: string;
    }) => {
        return apiClient.post<{ success: boolean; data: PipelineStage }>(
            `/sales/pipelines/${pipelineId}/stages`,
            data
        );
    },

    // Update stage name
    updateStage: async (stageId: string, data: {
        name?: string;
        position?: number;
        win_probability?: number;
        stage_category?: string;
    }) => {
        return apiClient.put<{ success: boolean; data: PipelineStage }>(
            `/sales/pipelines/stages/${stageId}`,
            data
        );
    },

    // Delete stage
    deleteStage: async (stageId: string) => {
        return apiClient.delete<{ success: boolean; message: string }>(
            `/sales/pipelines/stages/${stageId}`
        );
    },
};
