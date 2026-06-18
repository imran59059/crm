export interface Ticket {
    id: string;
    tenant_id: string;
    ticket_number: string;
    subject: string;
    description: string;
    priority: "low" | "medium" | "high" | "urgent";
    status: "open" | "in_progress" | "resolved" | "closed";
    category?: string;
    source?: string;
    product_id?: string;
    contact_id?: string;
    assigned_to?: string;
    created_by?: string;
    created_at: string;
    updated_at: string;
    closed_at?: string;
    contact_first_name?: string;
    contact_last_name?: string;
    contact_email?: string;
    assigned_to_name?: string;
}

export interface TicketsResponse {
    success: boolean;
    data: Ticket[];
}

export interface TicketResponse {
    success: boolean;
    data: Ticket;
}

export interface CreateTicketInput {
    subject: string;
    description?: string;
    priority?: "low" | "medium" | "high" | "urgent";
    status?: "open" | "in_progress" | "resolved" | "closed";
    contact_id?: string;
    assigned_to?: string;
    category?: string;
    source?: string;
    product_id?: string;
}

export interface UpdateTicketInput {
    subject?: string;
    description?: string;
    priority?: string;
    category?: string;
    status?: string;
    assigned_to?: string;
    resolution_note?: string;
    call_logged?: boolean;
    duration_minutes?: number;
}
