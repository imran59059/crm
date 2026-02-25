export type CampaignType = "Email" | "Social" | "Webinar" | "Content" | "Event" | "PPC";
export type CampaignStatus = "planned" | "Active" | "Paused" | "Draft" | "Completed";

export interface AudienceSegment {
    segment: string;
    count: number;
}

export interface WeeklyPerformanceData {
    week: string;
    leads: number;
    reach: number;
}

export interface CampaignPerformance {
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
    converted: number;
    openRate: number;
    clickRate: number;
    conversionRate: number;
    weeklyData: WeeklyPerformanceData[];
}

export interface Campaign {
    id: string;
    name: string;
    description: string;
    type: CampaignType;
    status: CampaignStatus | string; // backend uses 'planned', frontend uses 'Active/Paused/Draft/Completed'
    reach: number;
    leadsGenerated: number;
    conversion: number;
    startDate: string;
    endDate: string;
    budget: number;
    spent: number;
    owner: string;
    audience?: AudienceSegment[];
    performance?: CampaignPerformance;
    created_at?: string;
    updated_at?: string;
}

export interface CampaignsResponse {
    success: boolean;
    data: Campaign[];
}

export interface CampaignResponse {
    success: boolean;
    data: Campaign;
}

export interface CreateCampaignInput {
    name: string;
    description?: string;
    type: CampaignType;
    budget?: number;
    expected_revenue?: number;
    start_date?: string;
    end_date?: string;
    owner?: string;
}

export interface UpdateCampaignInput {
    name?: string;
    description?: string;
    type?: CampaignType;
    budget?: number;
    spent?: number;
    expected_revenue?: number;
    start_date?: string;
    end_date?: string;
    status?: string | CampaignStatus;
}
