import { apiClient as api } from "./client";

export interface SequenceStep {
    id?: string;
    step_type: "email" | "delay" | "condition";
    order_index?: number;
    subject?: string;
    body?: string;
    delay_days?: number;
    delay_hours?: number;
    delay_minutes?: number;
    condition_type?: "opened" | "not_opened";
    condition_value?: string;
    true_step_index?: number;
    false_step_index?: number;
}

export interface Sequence {
    id: string;
    name: string;
    status: "active" | "paused" | "draft";
    step_count?: number;
    enrollment_count?: number;
    created_at?: string;
    updated_at?: string;
    steps?: SequenceStep[];
    openRate?: number;
    replyRate?: number;
    lastEdited?: string;
    enrolled?: number;
}

export const sequenceApi = {
    getAll: () => api.get<any>("/sequences"),

    getById: (id: string) => api.get<any>(`/sequences/${id}`),

    create: (data: { name: string; steps: SequenceStep[] }) =>
        api.post<any>("/sequences", data),

    update: (id: string, data: { name: string; status?: string; steps: SequenceStep[] }) =>
        api.put<any>(`/sequences/${id}`, data),

    delete: (id: string) => api.delete<any>(`/sequences/${id}`),

    getAnalytics: (id: string) => api.get<any>(`/sequences/${id}/analytics`),

    enroll: (sequence_id: string, lead_id: string | number) =>
        api.post<any>("/sequences/enroll", { sequence_id, lead_id }),

    bulkEnroll: (data: { sequence_id: string, target_type: 'lead' | 'contact', filters: any }) =>
        api.post<any>("/sequences/bulk-enroll", data),

    getLeadEnrollments: (leadId: string | number) =>
        api.get<any>(`/sequences/leads/${leadId}/enrollments`),

    unenroll: (enrollmentId: string | number) =>
        api.delete<any>(`/sequences/enrollments/${enrollmentId}`)
};
