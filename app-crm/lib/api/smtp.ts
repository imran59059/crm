import { apiClient as api } from "./client";

export interface SmtpConfig {
    id: string | number;
    provider_name: string;
    smtp_host: string;
    smtp_port: number;
    smtp_user: string;
    smtp_pass?: string;
    from_email: string;
    from_name: string;
    encryption: string;
    is_active: boolean;
    is_default: boolean;
    provider_limit: number;
    sender_emails?: string | string[];
    allocated_limit?: number;
    created_at: string;
}

export const smtpApi = {
    getAll: () => api.get("/smtp"),
    create: (data: Partial<SmtpConfig>) => api.post("/smtp", data),
    update: (id: number, data: Partial<SmtpConfig>) => api.put(`/smtp/${id}`, data),
    delete: (id: number) => api.delete(`/smtp/${id}`),
    testConnection: (data: any) => api.post("/smtp/test", data),
};
