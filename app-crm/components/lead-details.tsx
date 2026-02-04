"use client"

import { useState } from "react"
import { X, ArrowLeft, ArrowRight, Mail, Phone, MessageSquare, CheckCircle2, ChevronDown, UserCheck, Zap, Target } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Lead } from "@/lib/types/leads"
import { LeadScoringTab } from "./leads/lead-scoring-tab"

interface LeadDetailsProps {
    lead: Lead | null
    onClose: () => void
    allLeads: Lead[]
    currentIndex: number
    onNavigate: (index: number) => void
    onUpdate?: () => void
    onConvert?: () => void
}

export function LeadDetails({ lead, onClose, allLeads, currentIndex, onNavigate, onUpdate, onConvert }: LeadDetailsProps) {
    const [activeTab, setActiveTab] = useState("overview")
    const [expandedSections, setExpandedSections] = useState<string[]>(["information"])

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

    return (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center md:justify-end animate-in fade-in duration-200">
            <div className="w-full md:ml-auto md:max-w-5xl bg-background flex flex-col h-[90vh] md:h-screen overflow-hidden rounded-t-2xl md:rounded-none animate-in slide-in-from-bottom md:slide-in-from-right duration-300 ease-out shadow-2xl">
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
                                    "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider",
                                    lead.lead_quality === 'hot' ? "bg-red-100 text-red-700" :
                                        lead.lead_quality === 'warm' ? "bg-yellow-100 text-yellow-700" :
                                            "bg-cyan-100 text-cyan-700"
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
                </div>

                {/* Tabs */}
                <div className="border-b border-border px-4 md:px-6 flex gap-4 md:gap-6 flex-shrink-0 overflow-x-auto bg-muted/20">
                    {[
                        { id: "overview", label: "Overview", icon: Target },
                        { id: "scoring", label: "Lead Scoring", icon: Zap },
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
                                <div className="border border-border rounded-xl p-6 bg-blue-50/20">
                                    <h3 className="font-bold text-foreground mb-4">Quick Actions</h3>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        <button className="p-3 bg-white border border-border rounded-lg text-sm font-medium hover:border-blue-400 hover:text-blue-600 transition-all shadow-sm">Log Call</button>
                                        <button className="p-3 bg-white border border-border rounded-lg text-sm font-medium hover:border-blue-400 hover:text-blue-600 transition-all shadow-sm">Send Email</button>
                                        <button className="p-3 bg-white border border-border rounded-lg text-sm font-medium hover:border-blue-400 hover:text-blue-600 transition-all shadow-sm">Schedule</button>
                                        <button className="p-3 bg-white border border-border rounded-lg text-sm font-medium hover:border-blue-400 hover:text-blue-600 transition-all shadow-sm">Add Note</button>
                                    </div>
                                </div>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base font-bold">Contact Timeline</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-center py-20 text-muted-foreground">
                                            <div className="bg-muted w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                                                <MessageSquare className="h-6 w-6 opacity-20" />
                                            </div>
                                            <p className="text-sm">No activity records yet.</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="space-y-6">
                                <div className="border border-border rounded-xl overflow-hidden shadow-sm">
                                    <button
                                        onClick={() => toggleSection("information")}
                                        className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors border-b border-border"
                                    >
                                        <h3 className="font-bold text-foreground text-sm uppercase tracking-wider">Lead Information</h3>
                                        <ChevronDown
                                            size={18}
                                            className={cn("transition-transform", expandedSections.includes("information") ? "rotate-180" : "")}
                                        />
                                    </button>
                                    {expandedSections.includes("information") && (
                                        <div className="p-4 space-y-4">
                                            {[
                                                { label: "Phone", value: lead.phone },
                                                { label: "Email", value: lead.email },
                                                { label: "Source", value: lead.source },
                                                { label: "Status", value: lead.status },
                                                { label: "Owner", value: lead.owner_name }
                                            ].map((item) => (
                                                <div key={item.label}>
                                                    <p className="text-[10px] font-bold text-blue-600/70 uppercase mb-1">{item.label}</p>
                                                    <p className="text-sm font-medium text-foreground">{item.value || "-"}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "scoring" && (
                        <LeadScoringTab leadId={lead.id} onScoreUpdate={onUpdate} />
                    )}

                    {activeTab === "activity" && (
                        <div className="p-6">
                            <div className="border border-dashed border-border rounded-xl p-20 text-center text-muted-foreground bg-gray-50/50">
                                <p>Activity log coming soon...</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
