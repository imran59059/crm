import { apiClient } from './client'

export interface Activity {
    id: string;
    type: 'call' | 'email' | 'meeting' | 'note' | 'task' | 'status_change';
    subject: string;
    description: string;
    occurred_at: string;
    duration_minutes: number | null;
    lead_id: string | null;
    contact_id: string | null;
    creator_name?: string;
    call_direction?: 'Inbound' | 'Outbound';
    call_outcome?: string;
    next_follow_up?: string;
}

export interface CreateActivityInput {
    type: string;
    subject: string;
    description?: string;
    occurred_at?: string | Date;
    duration_minutes?: number;
    lead_id?: string;
    contact_id?: string;
    call_direction?: 'Inbound' | 'Outbound';
    call_outcome?: string;
    next_follow_up?: string | Date;
}

export const activitiesApi = {
    log: (data: CreateActivityInput) =>
        apiClient.post<{ success: boolean; data: { activity_id: string } }>('/activities', data),

    getByLead: (leadId: string) =>
        apiClient.get<{ success: boolean; data: Activity[] }>(`/activities/lead/${leadId}`),
}
