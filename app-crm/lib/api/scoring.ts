import { apiClient as client } from "./client"

export interface ScoringData {
    framework_type: 'BANT' | 'CHAMP' | 'MANUAL'
    data: any
}

export interface ScoreResponse {
    score: number
    quality: string
    framework_type: string
}

export const scoringApi = {
    addScore: (leadId: string, data: ScoringData) =>
        client.post<ScoreResponse>(`/scoring/${leadId}/score`, data),

    getHistory: (leadId: string) =>
        client.get<{ data: any[] }>(`/scoring/${leadId}/score`),

    // Scoring Rules
    getRules: () =>
        client.get<{ data: any[] }>('/scoring/rules'),

    createRule: (data: any) =>
        client.post('/scoring/rules', data),

    updateRule: (id: string, data: any) =>
        client.put(`/scoring/rules/${id}`, data),

    deleteRule: (id: string) =>
        client.delete(`/scoring/rules/${id}`),

    recalculate: () =>
        client.post('/scoring/recalculate'),

    updateGlobalRulePreference: (ruleId: string, data: { is_active: boolean; points_override?: number }) =>
        client.patch(`/scoring/rules/global/${ruleId}`, data)
}
