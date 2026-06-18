import { useState, useEffect, useCallback } from "react"
import { X, ArrowLeft, ArrowRight, Mail, Phone, PhoneIncoming, PhoneOutgoing, MessageSquare, CheckCircle2, ChevronDown, ChevronUp, UserCheck, User, Zap, Target, Loader2, Clock, Calendar, Briefcase, Building2, Globe, DollarSign, Trash2, Play, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Lead } from "@/lib/types/leads"
import { LeadScoringTab } from "./leads/lead-scoring-tab"
import { activitiesApi, type Activity } from "@/lib/api/activities"
import { toast } from "sonner"
import { format } from "date-fns"
import { LogCallModal } from "./leads/log-call-modal"
import { SendEmailModal } from "./leads/send-email-modal"
import { ScheduleModal } from "./leads/schedule-modal"
import { AddNoteModal } from "./leads/add-note-modal"
import { sequenceApi } from "@/lib/api/sequences"

interface LeadDetailsProps {
    lead: Lead | null
    onClose: () => void
    allLeads: Lead[]
    currentIndex: number
    onNavigate: (index: number) => void
    onUpdate?: () => void
    onConvert?: () => void
    statuses?: any[]
    isEmbedded?: boolean
}

export function LeadDetails({ lead, onClose, allLeads, currentIndex, onNavigate, onUpdate, onConvert, statuses = [], isEmbedded = false }: LeadDetailsProps) {
    const [activeTab, setActiveTab] = useState("overview")
    const [expandedSections, setExpandedSections] = useState<string[]>(["information"])
    const [activities, setActivities] = useState<Activity[]>([])
    const [isLoadingActivities, setIsLoadingActivities] = useState(false)
    const [isLogging, setIsLogging] = useState<string | null>(null)
    const [isLogCallModalOpen, setIsLogCallModalOpen] = useState(false)
    const [isSendEmailModalOpen, setIsSendEmailModalOpen] = useState(false)
    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
    const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false)

    const fetchActivities = useCallback(async () => {
        if (!lead?.id) return
        try {
            setIsLoadingActivities(true)
            const res = await activitiesApi.getByLead(lead.id)
            if (res.success) {
                setActivities(res.data)
            }
        } catch (error) {
            console.error("Error fetching activities:", error)
        } finally {
            setIsLoadingActivities(false)
        }
    }, [lead?.id, lead?.status])

    useEffect(() => {
        fetchActivities()
    }, [fetchActivities])

    if (!lead) return null

    const toggleSection = (section: string) => {
        setExpandedSections((prev) => (prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]))
    }

    const handlePrevLead = () => {
        if (currentIndex > 0) {
            onNavigate(currentIndex - 1)
        }
    }

    const handleNextLead = () => {
        if (currentIndex < allLeads.length - 1) {
            onNavigate(currentIndex + 1)
        }
    }

    const getLeadInitials = () => {
        const firstInitial = lead.first_name?.charAt(0) || ""
        const lastInitial = lead.last_name?.charAt(0) || ""
        return (firstInitial + lastInitial).toUpperCase()
    }

    const getLeadFullName = () => {
        return `${lead.first_name || ""} ${lead.last_name || ""}`.trim()
    }

    const handleQuickAction = async (type: string) => {
        if (!lead?.id) return

        if (type === 'call') {
            setIsLogCallModalOpen(true)
            return
        }

        if (type === 'email') {
            setIsSendEmailModalOpen(true)
            return
        }

        if (type === 'meeting') {
            setIsScheduleModalOpen(true)
            return
        }

        if (type === 'note') {
            setIsAddNoteModalOpen(true)
            return
        }

        let subject = ""
        let description = ""

        switch (type) {
            case 'call':
                subject = "Logged a Call"
                description = "Made a phone call to the lead."
                break
            case 'email':
                subject = "Sent an Email"
                description = "Sent a follow-up email to the lead."
                break
            case 'note':
                subject = "Added a Note"
                description = "New note added to lead record."
                break
            case 'meeting':
                subject = "Scheduled Meeting"
                description = "A new meeting has been scheduled."
                break
        }

        try {
            setIsLogging(type)
            await activitiesApi.log({
                type: type.charAt(0).toUpperCase() + type.slice(1),
                lead_id: lead.id,
                subject,
                description,
                occurred_at: new Date()
            })
            toast.success(`${subject} successfully`)
            fetchActivities()
            if (onUpdate) onUpdate()
        } catch (error) {
            toast.error("Failed to log activity")
        } finally {
            setIsLogging(null)
        }
    }

    const getActivityIcon = (type: string) => {
        switch (type) {
            case 'call': return <Phone size={14} className="text-blue-600 dark:text-blue-400" />
            case 'email': return <Mail size={14} className="text-indigo-600 dark:text-indigo-400" />
            case 'meeting': return <Calendar size={14} className="text-emerald-600 dark:text-emerald-400" />
            case 'status_change': return <CheckCircle2 size={14} className="text-amber-600 dark:text-amber-400" />
            default: return <MessageSquare size={14} className="text-muted-foreground" />
        }
    }

    if (isEmbedded) {
        return (
            <div className="space-y-6">
                {/* Tabs */}
                <div className="flex gap-4 md:gap-6 border-b border-border overflow-x-auto">
                    {[
                        { id: "overview", label: "Overview", icon: Target },
                        { id: "scoring", label: "Lead Scoring", icon: Zap },
                        { id: "sequences", label: "Sequences", icon: Clock },
                        { id: "activity", label: "Activity", icon: MessageSquare }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                "py-3 px-1 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
                                activeTab === tab.id
                                    ? "border-blue-600 text-blue-600"
                                    : "border-transparent text-muted-foreground hover:text-foreground",
                            )}
                        >
                            <tab.icon className="h-4 w-4" />
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Body Content */}
                <div className="pt-2">
                    {activeTab === "overview" && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-2 space-y-6">
                                <div className="border border-border rounded-xl p-6 bg-primary/5">
                                    <h3 className="font-bold text-foreground mb-4 text-sm flex items-center gap-2">
                                        <Zap className="h-4 w-4 text-primary" />
                                        Quick Actions
                                    </h3>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {[
                                            { id: 'call', label: 'Log Call', icon: Phone },
                                            { id: 'email', label: 'Send Email', icon: Mail },
                                            { id: 'meeting', label: 'Schedule', icon: Calendar },
                                            { id: 'note', label: 'Add Note', icon: MessageSquare }
                                        ].map(action => (
                                            <button
                                                key={action.id}
                                                onClick={() => handleQuickAction(action.id)}
                                                disabled={isLogging !== null}
                                                className="flex flex-col items-center gap-2 p-3 bg-card border border-border rounded-lg text-xs font-semibold hover:border-primary/50 hover:text-primary transition-all shadow-sm group"
                                            >
                                                {isLogging === action.id ? (
                                                    <Loader2 size={16} className="animate-spin text-primary" />
                                                ) : (
                                                    <action.icon size={16} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                )}
                                                {action.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Activity Card */}
                                <Card className="overflow-hidden border-border">
                                    <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                                        <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center justify-between">
                                            <span>Contact Timeline</span>
                                            {isLoadingActivities && <Loader2 size={12} className="animate-spin" />}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-0">
                                        {activities.filter(a => a.type !== 'status_change').length > 0 ? (
                                            <div className="divide-y divide-border/50">
                                                {activities.filter(a => a.type !== 'status_change').slice(0, 5).map((activity) => (
                                                    <div key={activity.id} className="p-4 hover:bg-muted/30 transition-colors">
                                                        <div className="flex gap-3">
                                                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                                                                {getActivityIcon(activity.type)}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center justify-between mb-0.5">
                                                                    <p className="text-sm font-bold text-foreground truncate">{activity.subject}</p>
                                                                    <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
                                                                        {format(new Date(activity.occurred_at), "MMM d, HH:mm")}
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{activity.description}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-10 text-muted-foreground text-sm">No activity records.</div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Side Info */}
                            <div className="space-y-6">
                                <div className="border border-border rounded-xl overflow-hidden">
                                    <div className="p-4 space-y-4 bg-card">
                                        {[
                                            { label: "Phone", value: lead.phone, icon: Phone, color: "text-blue-500" },
                                            { label: "Email", value: lead.email, icon: Mail, color: "text-indigo-500" },
                                            { label: "Job Title", value: lead.job_title, icon: Briefcase, color: "text-purple-500" },
                                            { label: "Source", value: lead.source, icon: Globe, color: "text-blue-500" },
                                            { label: "Status", value: lead.status, icon: Zap, color: "text-primary" }
                                        ].map((item) => (
                                            <div key={item.label}>
                                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight mb-1">{item.label}</p>
                                                <p className="text-sm font-medium">{item.value || "—"}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    {activeTab === "scoring" && (
                        <LeadScoringTab leadId={lead.id} onScoreUpdate={onUpdate} />
                    )}
                    {activeTab === "sequences" && (
                        <LeadSequencesTab leadId={lead.id} onUpdate={onUpdate} />
                    )}
                    {activeTab === "activity" && (
                        <div className="max-w-3xl mx-auto">
                            {/* Full Activity View Simplified */}
                            <p className="text-sm text-muted-foreground mb-4">Full activity history for {getLeadFullName()}</p>
                            {/* ... more simplified view ... */}
                        </div>
                    )}
                </div>

                {/* Modals needed specifically for lead details */}
                <LogCallModal
                    isOpen={isLogCallModalOpen}
                    onClose={() => setIsLogCallModalOpen(false)}
                    leadId={lead.id}
                    onSuccess={() => {
                        fetchActivities()
                        if (onUpdate) onUpdate()
                    }}
                />
                <SendEmailModal
                    isOpen={isSendEmailModalOpen}
                    onClose={() => setIsSendEmailModalOpen(false)}
                    lead={lead}
                    onSuccess={() => {
                        fetchActivities()
                        if (onUpdate) onUpdate()
                    }}
                />
                <ScheduleModal
                    isOpen={isScheduleModalOpen}
                    onClose={() => setIsScheduleModalOpen(false)}
                    leadId={lead.id}
                    onSuccess={() => {
                        fetchActivities()
                        if (onUpdate) onUpdate()
                    }}
                />
                <AddNoteModal
                    isOpen={isAddNoteModalOpen}
                    onClose={() => setIsAddNoteModalOpen(false)}
                    leadId={lead.id}
                    onSuccess={() => {
                        fetchActivities()
                        if (onUpdate) onUpdate()
                    }}
                />
            </div>
        )
    }

    return (
        <>
            <div
                className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center md:justify-end animate-in fade-in duration-200"
                onClick={onClose}
            >
                <div
                    className="w-full md:ml-auto md:max-w-5xl bg-background flex flex-col h-[90vh] md:h-screen overflow-hidden rounded-t-2xl md:rounded-none animate-in slide-in-from-bottom md:slide-in-from-right duration-300 ease-out shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="border-b border-border p-4 md:p-6 flex items-center justify-between flex-shrink-0">
                        <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
                            <button
                                onClick={onClose}
                                className="p-2 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
                                title="Close"
                            >
                                <X size={20} />
                            </button>
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                                {getLeadInitials()}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h1 className="text-base md:text-xl font-bold text-foreground truncate">{getLeadFullName()}</h1>
                                <div className="flex items-center gap-2">
                                    <span className={cn(
                                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border",
                                        lead.lead_quality === 'hot' ? "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20" :
                                            lead.lead_quality === 'warm' ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20" :
                                                "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20"
                                    )}>
                                        {lead.lead_quality || 'cold'}
                                    </span>
                                    <p className="text-xs md:text-sm text-muted-foreground truncate hidden sm:block">{lead.company_name || "No company"}</p>
                                </div>
                            </div>
                        </div>

                        {/* Navigation */}
                        <div className="hidden md:flex items-center gap-2 flex-shrink-0 mr-4">
                            <span className="text-sm text-muted-foreground mr-2">
                                {currentIndex + 1} of {allLeads.length}
                            </span>
                            <button
                                onClick={handlePrevLead}
                                disabled={currentIndex === 0}
                                className="p-2 hover:bg-muted rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ArrowLeft size={18} />
                            </button>
                            <button
                                onClick={handleNextLead}
                                disabled={currentIndex === allLeads.length - 1}
                                className="p-2 hover:bg-muted rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ArrowRight size={18} />
                            </button>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1">
                            <button
                                className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground disabled:opacity-30"
                                title="Convert to Contact"
                                onClick={onConvert}
                                disabled={lead.status === 'converted'}
                            >
                                <UserCheck size={20} />
                            </button>
                            <button className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground" title="More">
                                <span className="text-xl">⋯</span>
                            </button>
                        </div>
                    </div>                    {/* Tabs */}
                    <div className="border-b border-border px-4 md:px-6 flex gap-4 md:gap-6 flex-shrink-0 overflow-x-auto bg-muted/20">
                        {[
                            { id: "overview", label: "Overview", icon: Target },
                            { id: "scoring", label: "Lead Scoring", icon: Zap },
                            { id: "sequences", label: "Sequences", icon: Clock },
                            { id: "activity", label: "Activity", icon: MessageSquare }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={cn(
                                    "py-4 px-1 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
                                    activeTab === tab.id
                                        ? "border-blue-600 text-blue-600"
                                        : "border-transparent text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <tab.icon className="h-4 w-4" />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-auto">
                        {activeTab === "overview" && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 md:p-6">
                                <div className="md:col-span-2 space-y-6">
                                    <div className="border border-border rounded-xl p-6 bg-primary/5">
                                        <h3 className="font-bold text-foreground mb-4 text-sm flex items-center gap-2">
                                            <Zap className="h-4 w-4 text-primary" />
                                            Quick Actions
                                        </h3>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            {[
                                                { id: 'call', label: 'Log Call', icon: Phone },
                                                { id: 'email', label: 'Send Email', icon: Mail },
                                                { id: 'meeting', label: 'Schedule', icon: Calendar },
                                                { id: 'note', label: 'Add Note', icon: MessageSquare }
                                            ].map(action => (
                                                <button
                                                    key={action.id}
                                                    onClick={() => handleQuickAction(action.id)}
                                                    disabled={isLogging !== null}
                                                    className="flex flex-col items-center gap-2 p-3 bg-card border border-border rounded-lg text-xs font-semibold hover:border-primary/50 hover:text-primary transition-all shadow-sm group"
                                                >
                                                    {isLogging === action.id ? (
                                                        <Loader2 size={16} className="animate-spin text-primary" />
                                                    ) : (
                                                        <action.icon size={16} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                    )}
                                                    {action.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <Card className="overflow-hidden border-border transition-all duration-300">
                                        <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                                            <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center justify-between">
                                                <span>Contact Timeline</span>
                                                {isLoadingActivities && <Loader2 size={12} className="animate-spin" />}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="p-0">
                                            {activities.filter(a => a.type !== 'status_change').length > 0 ? (
                                                <div className="divide-y divide-border/50">
                                                    {activities.filter(a => a.type !== 'status_change').slice(0, 5).map((activity) => (
                                                        <div key={activity.id} className="p-4 hover:bg-muted/30 transition-colors">
                                                            <div className="flex gap-3">
                                                                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                                                                    {getActivityIcon(activity.type)}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center justify-between mb-0.5">
                                                                        <p className="text-sm font-bold text-foreground truncate">{activity.subject}</p>
                                                                        <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
                                                                            {format(new Date(activity.occurred_at), "MMM d, yyyy · HH:mm")}
                                                                        </span>
                                                                    </div>
                                                                    {activity.description && (activity.description.startsWith('status_flow:') || activity.description.includes('status was changed to')) ? (
                                                                        <div className="mt-2 mb-3">
                                                                            {(() => {
                                                                                let oldStatus = 'None';
                                                                                let newStatus = '';
                                                                                let reason = '';

                                                                                if (activity.description.startsWith('status_flow:')) {
                                                                                    const [flowPart, reasonPart] = activity.description.split('|');
                                                                                    const flow = flowPart.replace('status_flow:', '');
                                                                                    [oldStatus, newStatus] = flow.split('->');
                                                                                    reason = reasonPart?.replace('reason:', '') || '';
                                                                                } else {
                                                                                    newStatus = activity.description.split('to ').pop() || '';
                                                                                    oldStatus = 'Previous';
                                                                                }

                                                                                const getStatusDisplay = (val: string) => {
                                                                                    const statusConfig = statuses.find(s => s.value === val);
                                                                                    return {
                                                                                        label: statusConfig?.label || val.replace(/_/g, ' '),
                                                                                        color: statusConfig?.color || '#64748b'
                                                                                    };
                                                                                };

                                                                                const fromStatus = getStatusDisplay(oldStatus);
                                                                                const toStatus = getStatusDisplay(newStatus);

                                                                                return (
                                                                                    <div className="space-y-2">
                                                                                        <div className="flex items-center gap-2 py-1 px-2 bg-muted/50 border border-border w-fit rounded-md">
                                                                                            <Badge variant="outline" className="capitalize bg-card text-muted-foreground border-border px-1.5 py-0 text-[9px] font-medium">
                                                                                                {fromStatus.label}
                                                                                            </Badge>
                                                                                            <ArrowRight size={10} className="text-muted-foreground/30" />
                                                                                            <Badge
                                                                                                className="capitalize text-white border-transparent px-1.5 py-0 text-[10px] font-bold shadow-sm"
                                                                                                style={{ backgroundColor: toStatus.color }}
                                                                                            >
                                                                                                {toStatus.label}
                                                                                            </Badge>
                                                                                        </div>
                                                                                        {reason && (
                                                                                            <p className="text-[10px] text-muted-foreground italic border-l border-primary/30 pl-2">
                                                                                                "{reason}"
                                                                                            </p>
                                                                                        )}
                                                                                    </div>
                                                                                );
                                                                            })()}
                                                                        </div>
                                                                    ) : (
                                                                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed" title={activity.description}>{activity.description}</p>
                                                                    )}

                                                                    {activity.type === 'call' && (
                                                                        <div className="flex flex-wrap gap-2 mt-2">
                                                                            {activity.call_direction && (
                                                                                <span className={cn(
                                                                                    "px-1.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 border",
                                                                                    activity.call_direction === 'Inbound' ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                                                                                )}>
                                                                                    {activity.call_direction === 'Inbound' ? <PhoneIncoming size={10} /> : <PhoneOutgoing size={10} />}
                                                                                    {activity.call_direction}
                                                                                </span>
                                                                            )}
                                                                            {activity.call_outcome && (
                                                                                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                                                                                    {activity.call_outcome}
                                                                                </span>
                                                                            )}
                                                                            {activity.duration_minutes && (
                                                                                <span className="px-1.5 py-0.5 rounded-md bg-slate-50 text-slate-500 border border-slate-100 text-[10px] font-medium flex items-center gap-1">
                                                                                    <Clock size={10} />
                                                                                    {activity.duration_minutes}m
                                                                                </span>
                                                                            )}
                                                                            {activity.next_follow_up && (
                                                                                <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold flex items-center gap-1">
                                                                                    <Calendar size={10} />
                                                                                    Next: {format(new Date(activity.next_follow_up), "MMM d")}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    )}

                                                                    <div className="flex items-center gap-1.5 mt-2.5">
                                                                        <div className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center">
                                                                            <UserCheck size={10} className="text-primary" />
                                                                        </div>
                                                                        <span className="text-[10px] font-medium text-primary/80 uppercase tracking-tight">
                                                                            {activity.creator_name || "System"}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    {activities.length > 5 && (
                                                        <button
                                                            onClick={() => setActiveTab("activity")}
                                                            className="w-full py-3 text-[11px] font-bold text-blue-600 hover:bg-blue-50 transition-colors uppercase tracking-widest border-t border-border/50"
                                                        >
                                                            View Full History ({activities.length})
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="text-center py-20 text-muted-foreground">
                                                    <div className="bg-muted w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                                                        <MessageSquare className="h-6 w-6 opacity-20" />
                                                    </div>
                                                    <p className="text-sm">No activity records yet.</p>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </div>

                                <div className="space-y-6">
                                    <div className="border border-border rounded-xl overflow-hidden shadow-sm">
                                        <button
                                            onClick={() => toggleSection("information")}
                                            className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors border-b border-border"
                                        >
                                            <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Lead Details</h3>
                                            <ChevronDown
                                                size={18}
                                                className={cn("transition-transform", expandedSections.includes("information") ? "rotate-180" : "")}
                                            />
                                        </button>
                                        {expandedSections.includes("information") && (
                                            <div className="p-4 space-y-5 bg-card">
                                                <div className="grid grid-cols-1 gap-4">
                                                    {[
                                                        { label: "Phone", value: lead.phone, icon: Phone, color: "text-blue-500" },
                                                        { label: "Email", value: lead.email, icon: Mail, color: "text-indigo-500" },
                                                        { label: "Job Title", value: lead.job_title, icon: Briefcase, color: "text-purple-500" },
                                                        { label: "Industry", value: lead.industry, icon: Building2, color: "text-emerald-500" },
                                                        { label: "Source", value: lead.source, icon: Globe, color: "text-blue-500" },
                                                        { label: "Company Size", value: lead.company_size, icon: User, color: "text-slate-500" },
                                                        { label: "Annual Revenue", value: lead.annual_revenue, icon: DollarSign, color: "text-amber-500" },
                                                        { label: "Website", value: lead.website, icon: Globe, isLink: true, color: "text-blue-500" },
                                                        { label: "Country", value: lead.country, icon: Globe, color: "text-emerald-500" },
                                                        { label: "Status", value: lead.status, icon: Zap, color: "text-primary" },
                                                        { label: "Lead Owner", value: lead.owner_name, icon: UserCheck, color: "text-primary" }
                                                    ].map((item) => (
                                                        <div key={item.label} className="group">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <item.icon size={12} className={cn(item.color, "opacity-70")} />
                                                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{item.label}</p>
                                                            </div>
                                                            {item.isLink && item.value ? (
                                                                <a
                                                                    href={item.value.startsWith('http') ? item.value : `https://${item.value}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
                                                                >
                                                                    {item.value}
                                                                </a>
                                                            ) : (
                                                                <p className="text-sm font-medium text-foreground">{item.value || "—"}</p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "scoring" && (
                            <LeadScoringTab leadId={lead.id} onScoreUpdate={onUpdate} />
                        )}

                        {activeTab === "sequences" && (
                            <div className="p-4 md:p-6 max-w-3xl mx-auto">
                                <LeadSequencesTab leadId={lead.id} onUpdate={onUpdate} />
                            </div>
                        )}

                        {activeTab === "activity" && (
                            <div className="p-4 md:p-6 max-w-3xl mx-auto">
                                <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
                                    <Clock className="h-5 w-5 text-blue-600" />
                                    Activity History
                                </h2>
                                {activities.length > 0 ? (
                                    <div className="space-y-8 relative before:absolute before:inset-0 before:ml-[1.125rem] before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-primary/20 before:via-muted before:to-transparent">
                                        {activities.map((activity) => (
                                            <div key={activity.id} className="relative flex items-start gap-4">
                                                <div className="relative z-10 w-9 h-9 rounded-full bg-card border-2 border-border shadow-sm flex items-center justify-center flex-shrink-0">
                                                    {getActivityIcon(activity.type)}
                                                </div>
                                                <div className="flex-1 min-w-0 bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-all">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <h3 className="text-sm font-bold text-foreground">{activity.subject}</h3>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                                            {format(new Date(activity.occurred_at), "MMM d, yyyy · HH:mm")}
                                                        </span>
                                                    </div>

                                                    {activity.description && (activity.description.startsWith('status_flow:') || activity.description.includes('status was changed to')) ? (
                                                        <div className="space-y-4 mb-4">
                                                            {(() => {
                                                                let oldStatus = 'None';
                                                                let newStatus = '';
                                                                let reason = '';

                                                                if (activity.description.startsWith('status_flow:')) {
                                                                    const [flowPart, reasonPart] = activity.description.split('|');
                                                                    const flow = flowPart.replace('status_flow:', '');
                                                                    [oldStatus, newStatus] = flow.split('->');
                                                                    reason = reasonPart?.replace('reason:', '') || '';
                                                                } else {
                                                                    // Fallback for old format: "Lead status was changed to qualified"
                                                                    newStatus = activity.description.split('to ').pop() || '';
                                                                    oldStatus = 'Previous';
                                                                }

                                                                const getStatusDisplay = (val: string) => {
                                                                    const statusConfig = statuses.find(s => s.value === val);
                                                                    return {
                                                                        label: statusConfig?.label || val.replace(/_/g, ' '),
                                                                        color: statusConfig?.color || '#64748b'
                                                                    };
                                                                };

                                                                const fromStatus = getStatusDisplay(oldStatus);
                                                                const toStatus = getStatusDisplay(newStatus);

                                                                return (
                                                                    <>
                                                                        <div className="flex items-center gap-3 py-2 px-3 bg-muted/50 border border-border w-fit rounded-lg">
                                                                            <div className="flex flex-col items-center">
                                                                                <span className="text-[8px] font-bold text-muted-foreground uppercase mb-1">From</span>
                                                                                <Badge variant="outline" className="capitalize bg-card text-muted-foreground border-border px-2 py-0 text-[10px]">
                                                                                    {fromStatus.label}
                                                                                </Badge>
                                                                            </div>

                                                                            <ArrowRight size={14} className="text-muted-foreground/30 mt-4" />

                                                                            <div className="flex flex-col items-center">
                                                                                <span className="text-[8px] font-bold text-muted-foreground uppercase mb-1">To</span>
                                                                                <Badge
                                                                                    className="capitalize text-white border-transparent px-2 py-0 text-[10px] font-bold shadow-sm"
                                                                                    style={{ backgroundColor: toStatus.color }}
                                                                                >
                                                                                    {toStatus.label}
                                                                                </Badge>
                                                                            </div>
                                                                        </div>
                                                                        {reason && (
                                                                            <div className="flex flex-col gap-1.5 pl-3 border-l-2 border-primary/30">
                                                                                <span className="text-[9px] font-bold text-primary opacity-60 uppercase tracking-wider">Remarks</span>
                                                                                <p className="text-xs text-muted-foreground italic leading-relaxed">
                                                                                    "{reason}"
                                                                                </p>
                                                                            </div>
                                                                        )}
                                                                    </>
                                                                );
                                                            })()}
                                                        </div>
                                                    ) : (
                                                        <p className="text-xs text-muted-foreground leading-relaxed mb-4">{activity.description}</p>
                                                    )}

                                                    {activity.type === 'call' && (
                                                        <div className="flex flex-wrap gap-2 mb-4 bg-muted/30 p-3 rounded-lg border border-border">
                                                            {activity.call_direction && (
                                                                <div className="flex flex-col gap-1">
                                                                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Type</span>
                                                                    <span className={cn(
                                                                        "px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 w-fit",
                                                                        activity.call_direction === 'Inbound' ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                                                    )}>
                                                                        {activity.call_direction}
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {activity.call_outcome && (
                                                                <div className="flex flex-col gap-1">
                                                                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Outcome</span>
                                                                    <span className="px-2 py-1 rounded-md bg-muted text-foreground text-[10px] font-bold w-fit border border-border">
                                                                        {activity.call_outcome}
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {activity.duration_minutes && (
                                                                <div className="flex flex-col gap-1">
                                                                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Duration</span>
                                                                    <span className="px-2 py-1 rounded-md bg-muted/50 text-muted-foreground text-[10px] font-bold w-fit flex items-center gap-1 border border-border">
                                                                        <Clock size={10} />
                                                                        {activity.duration_minutes} mins
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {activity.next_follow_up && (
                                                                <div className="flex flex-col gap-1">
                                                                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Follow-up</span>
                                                                    <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-bold w-fit flex items-center gap-1 border border-primary/20">
                                                                        <Calendar size={10} />
                                                                        {format(new Date(activity.next_follow_up), "MMM d")}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    {activity.creator_name && (
                                                        <div className="flex items-center gap-2 pt-3 mt-auto border-t border-slate-50">
                                                            <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center">
                                                                <User size={10} className="text-slate-500" />
                                                            </div>
                                                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                                                                Logged by {activity.creator_name}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-20 bg-muted/20 rounded-2xl border border-dashed border-border">
                                        <MessageSquare className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
                                        <p className="text-sm text-muted-foreground font-medium">No activity history found for this lead.</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <LogCallModal
                isOpen={isLogCallModalOpen}
                onClose={() => setIsLogCallModalOpen(false)}
                leadId={lead.id}
                onSuccess={() => {
                    fetchActivities()
                    if (onUpdate) onUpdate()
                }}
            />

            <SendEmailModal
                isOpen={isSendEmailModalOpen}
                onClose={() => setIsSendEmailModalOpen(false)}
                lead={lead}
                onSuccess={() => {
                    fetchActivities()
                    if (onUpdate) onUpdate()
                }}
            />

            <ScheduleModal
                isOpen={isScheduleModalOpen}
                onClose={() => setIsScheduleModalOpen(false)}
                leadId={lead.id}
                onSuccess={() => {
                    fetchActivities()
                    if (onUpdate) onUpdate()
                }}
            />

            <AddNoteModal
                isOpen={isAddNoteModalOpen}
                onClose={() => setIsAddNoteModalOpen(false)}
                leadId={lead.id}
                onSuccess={() => {
                    fetchActivities()
                    if (onUpdate) onUpdate()
                }}
            />
        </>
    )
}

interface LeadSequencesTabProps {
    leadId: string | number
    onUpdate?: () => void
}

import { Sequence } from "@/lib/api/sequences"

export function LeadSequencesTab({ leadId, onUpdate }: LeadSequencesTabProps) {
    const [enrollments, setEnrollments] = useState<any[]>([])
    const [activeSequences, setActiveSequences] = useState<Sequence[]>([])
    const [selectedSequenceId, setSelectedSequenceId] = useState<string>("")
    const [isLoading, setIsLoading] = useState(true)
    const [isEnrolling, setIsEnrolling] = useState(false)
    const [isUnenrollingId, setIsUnenrollingId] = useState<string | null>(null)

    const fetchData = useCallback(async () => {
        try {
            setIsLoading(true)
            const [enrollmentsRes, sequencesRes] = await Promise.all([
                sequenceApi.getLeadEnrollments(leadId),
                sequenceApi.getAll()
            ])

            if (enrollmentsRes.success) {
                setEnrollments(enrollmentsRes.data)
            }
            if (sequencesRes.success) {
                // Only show active or paused sequences that the lead is NOT already enrolled in
                const enrolledSeqIds = new Set(enrollmentsRes.data.map((e: any) => e.sequence_id.toString()))
                const active = sequencesRes.data.filter((s: Sequence) =>
                    (s.status === 'active' || s.status === 'paused') && !enrolledSeqIds.has(s.id.toString())
                )
                setActiveSequences(active)
            }
        } catch (error) {
            console.error("Failed to load sequence details:", error)
            toast.error("Failed to load sequence details")
        } finally {
            setIsLoading(false)
        }
    }, [leadId])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    const handleEnroll = async () => {
        if (!selectedSequenceId) return
        try {
            setIsEnrolling(true)
            const res = await sequenceApi.enroll(selectedSequenceId, leadId)
            if (res.success) {
                toast.success("Successfully enrolled in sequence")
                setSelectedSequenceId("")
                fetchData()
                if (onUpdate) onUpdate()
            } else {
                toast.error(res.message || "Failed to enroll lead")
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to enroll lead")
        } finally {
            setIsEnrolling(false)
        }
    }

    const handleUnenroll = async (enrollmentId: string | number) => {
        if (!confirm("Are you sure you want to unenroll this lead from the sequence?")) return
        try {
            setIsUnenrollingId(enrollmentId.toString())
            const res = await sequenceApi.unenroll(enrollmentId)
            if (res.success) {
                toast.success("Successfully unenrolled from sequence")
                fetchData()
                if (onUpdate) onUpdate()
            } else {
                toast.error(res.message || "Failed to unenroll lead")
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to unenroll lead")
        } finally {
            setIsUnenrollingId(null)
        }
    }

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground animate-pulse">
                <Loader2 size={24} className="animate-spin text-primary" />
                <p className="text-xs italic">Loading sequence enrollments...</p>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Quick Enroll Section */}
            {/* <div className="border border-border rounded-xl p-5 bg-primary/5">
                <h3 className="font-bold text-foreground mb-3 text-sm flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" />
                    Quick Enroll
                </h3>
                <div className="flex flex-col sm:flex-row gap-3 items-end sm:items-center">
                    <div className="flex-1 w-full space-y-1.5">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Select Active/Paused Sequence</label>
                        <select
                            value={selectedSequenceId}
                            onChange={(e) => setSelectedSequenceId(e.target.value)}
                            className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none pr-8"
                        >
                            <option value="">Choose a sequence...</option>
                            {activeSequences.map((seq) => (
                                <option key={seq.id} value={seq.id}>
                                    {seq.name} ({seq.status}) - {seq.step_count || 0} steps
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        onClick={handleEnroll}
                        disabled={isEnrolling || !selectedSequenceId}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-bold shadow-md hover:bg-primary/95 transition-all disabled:opacity-50 h-[38px] whitespace-nowrap"
                    >
                        {isEnrolling ? <Loader2 size={16} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
                        Enroll Lead
                    </button>
                </div>
                {activeSequences.length === 0 && (
                    <p className="text-[10px] text-muted-foreground mt-2">
                        No additional active sequences available for enrollment.
                    </p>
                )}
            </div> */}

            {/* Enrolled Sequences List */}
            <div className="space-y-3">
                <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Sequence Enrollments ({enrollments.length})</h3>
                {enrollments.length > 0 ? (
                    <div className="border border-border rounded-xl overflow-hidden divide-y divide-border bg-card shadow-sm">
                        {enrollments.map((item) => {
                            const isEnrolled = item.status === 'enrolled' || item.status === 'active';
                            return (
                                <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/10 transition-colors">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-bold text-sm text-foreground">{item.sequence_name}</span>
                                            <span className={cn(
                                                "px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border",
                                                item.status === 'completed' ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                                                    isEnrolled ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                                                        "bg-slate-500/10 text-slate-600 border-slate-500/20"
                                            )}>
                                                {item.status}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap text-xs text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <Clock size={12} />
                                                Enrolled: {format(new Date(item.created_at), "MMM d, yyyy")}
                                            </span>
                                            {isEnrolled && (
                                                <span className="flex items-center gap-1 font-medium text-primary">
                                                    <Zap size={12} />
                                                    Current step: {item.current_step_order !== null && item.current_step_order !== undefined ? item.current_step_order + 1 : 1} of {item.step_count || 1}
                                                </span>
                                            )}
                                            {isEnrolled && item.next_run_at && (
                                                <span className="flex items-center gap-1 text-amber-600">
                                                    <Calendar size={12} />
                                                    Next Run: {format(new Date(item.next_run_at), "MMM d, HH:mm")}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 self-end sm:self-center">
                                        {isEnrolled && (
                                            <button
                                                onClick={() => handleUnenroll(item.id)}
                                                disabled={isUnenrollingId === item.id.toString()}
                                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-destructive/20 text-destructive hover:bg-destructive/5 px-3 py-1.5 text-xs font-bold transition-all disabled:opacity-50"
                                            >
                                                {isUnenrollingId === item.id.toString() ? (
                                                    <Loader2 size={12} className="animate-spin" />
                                                ) : (
                                                    <Trash2 size={12} />
                                                )}
                                                Unenroll
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed border-border">
                        <AlertCircle className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground font-medium">This lead is not enrolled in any sequences.</p>
                    </div>
                )}
            </div>
        </div>
    )
}

