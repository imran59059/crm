"use client"

import { useState, useEffect } from "react"
import { X, Users, Target, Zap, Loader2, Mail, Megaphone } from "lucide-react"
import { sequenceApi, Sequence } from "@/lib/api/sequences"
import { marketingApi } from "@/lib/api/marketing"
import { contactListsApi } from "@/lib/api/contacts"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface EnrollmentModalProps {
    isOpen: boolean
    onClose: () => void
    sequences: Sequence[]
}

export function EnrollmentModal({ isOpen, onClose, sequences }: EnrollmentModalProps) {
    const [loading, setLoading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [targetType, setTargetType] = useState<"lead" | "contact" | "campaign">("lead")
    const [selectedSequence, setSelectedSequence] = useState<string>("")
    const [availableOptions, setAvailableOptions] = useState<any[]>([])

    // Filters
    const [leadQuality, setLeadQuality] = useState("all")
    const [selectedId, setSelectedId] = useState("")

    useEffect(() => {
        if (isOpen) {
            fetchOptions()
        }
    }, [isOpen, targetType])

    const fetchOptions = async () => {
        try {
            setLoading(true)
            if (targetType === "contact") {
                const res = await contactListsApi.getAll()
                if (res.success) setAvailableOptions(res.data)
            } else if (targetType === "campaign") {
                const res = await marketingApi.getCampaigns()
                if (res.success) setAvailableOptions(res.data)
            }
        } catch (error) {
            console.error("Failed to fetch options")
        } finally {
            setLoading(false)
        }
    }

    const handleEnroll = async () => {
        if (!selectedSequence) {
            toast.error("Please select a sequence")
            return
        }

        try {
            setSubmitting(true)
            const filters: any = {}
            if (targetType === "lead") {
                filters.lead_quality = leadQuality
            } else if (targetType === "contact") {
                filters.list_id = selectedId
            } else if (targetType === "campaign") {
                filters.campaign_id = selectedId
            }

            const res = await sequenceApi.bulkEnroll({
                sequence_id: selectedSequence,
                target_type: targetType,
                filters
            })

            if (res.success) {
                toast.success(res.message || `Successfully enrolled targets`)
                onClose()
            }
        } catch (error) {
            toast.error("Bulk enrollment failed")
        } finally {
            setSubmitting(false)
        }
    }

    // Handle closing when clicking backdrop
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", handleEsc)
        return () => window.removeEventListener("keydown", handleEsc)
    }, [onClose])

    return (
        <div className={cn(
            "fixed inset-0 z-[100] transition-all duration-300",
            isOpen ? "visible" : "invisible"
        )}>
            {/* Backdrop */}
            <div
                className={cn(
                    "absolute inset-0 bg-background/80 backdrop-blur-sm transition-opacity duration-300",
                    isOpen ? "opacity-100" : "opacity-0"
                )}
                onClick={onClose}
            />

            {/* Drawer */}
            <div className={cn(
                "absolute top-0 right-0 h-[100vh] w-full max-w-[600px] bg-card border-l border-border shadow-2xl transition-transform duration-300 ease-in-out flex flex-col",
                isOpen ? "translate-x-0" : "translate-x-full"
            )}>
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-border bg-secondary/10">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                            <Zap size={20} fill="currentColor" />
                        </div>
                        <div>
                            <h2 className="font-bold text-lg text-foreground">Connect Sequence</h2>
                            <p className="text-xs text-muted-foreground mt-0.5">Enroll leads into automated sequences</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="rounded-full p-2 hover:bg-secondary transition-all active:scale-90 text-muted-foreground hover:text-foreground border border-transparent hover:border-border"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    {/* Step 1: Select Sequence */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold">1</div>
                            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Select Sequence</label>
                        </div>
                        <div className="relative group">
                            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <select
                                value={selectedSequence}
                                onChange={(e) => setSelectedSequence(e.target.value)}
                                className="w-full rounded-xl border border-border bg-background pl-10 pr-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none"
                            >
                                <option value="">Choose an active sequence...</option>
                                {sequences.filter(s => s.status === 'active').map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Step 2: Select Source */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold">2</div>
                            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Select Target Group</label>
                        </div>
                        <div className="grid grid-cols-3 gap-2 p-1.5 bg-secondary/30 rounded-xl border border-border/50">
                            {[
                                { id: 'lead', label: 'Leads', icon: Users },
                                { id: 'contact', label: 'Contacts', icon: Target },
                                { id: 'campaign', label: 'Campaigns', icon: Megaphone }
                            ].map((type) => (
                                <button
                                    key={type.id}
                                    onClick={() => {
                                        setTargetType(type.id as any);
                                        setSelectedId("");
                                    }}
                                    className={cn(
                                        "flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-lg transition-all border border-transparent",
                                        targetType === type.id
                                            ? "bg-card text-primary shadow-sm border-border font-bold"
                                            : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                                    )}
                                >
                                    <type.icon size={14} className={targetType === type.id ? "text-primary" : "text-muted-foreground"} />
                                    <span className="text-[10px]">{type.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Step 3: Filters */}
                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold">3</div>
                            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Configure Filters</label>
                        </div>

                        {targetType === "lead" ? (
                            <div className="space-y-3">
                                <p className="text-[11px] text-muted-foreground">Select lead quality category to enroll:</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {["all", "hot", "warm", "cold"].map((q) => (
                                        <button
                                            key={q}
                                            onClick={() => setLeadQuality(q)}
                                            className={cn(
                                                "px-3 py-2.5 text-xs rounded-lg border text-center capitalize transition-all",
                                                leadQuality === q
                                                    ? "bg-primary text-primary-foreground border-primary font-bold shadow-md shadow-primary/10"
                                                    : "border-border bg-background text-muted-foreground hover:bg-secondary"
                                            )}
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <p className="text-[11px] text-muted-foreground">
                                    {targetType === 'contact' ? 'Select a contact list:' : 'Select a campaign source:'}
                                </p>
                                {loading ? (
                                    <div className="flex flex-col items-center justify-center py-6 gap-3 text-muted-foreground animate-pulse">
                                        <Loader2 size={24} className="animate-spin text-primary" />
                                        <p className="text-xs italic">Fetching data...</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <select
                                            value={selectedId}
                                            onChange={(e) => setSelectedId(e.target.value)}
                                            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 appearance-none transition-all"
                                        >
                                            <option value="">Select an option...</option>
                                            {availableOptions.map(l => (
                                                <option key={l.id} value={l.id}>
                                                    {l.name} {l.member_count ? `(${l.member_count})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                        {availableOptions.length === 0 && !loading && (
                                            <p className="text-[10px] text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-100 flex items-center gap-2">
                                                <Target size={12} /> No available {targetType}s found.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-border bg-secondary/5 flex flex-col gap-3">
                    <button
                        onClick={handleEnroll}
                        disabled={submitting || !selectedSequence || (targetType !== 'lead' && !selectedId)}
                        className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3.5 rounded-xl text-sm font-bold shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none"
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={18} className="animate-spin" /> Enrolling...
                            </>
                        ) : (
                            <>
                                <Zap size={18} fill="currentColor" /> Connect & Start Sequence
                            </>
                        )}
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full px-4 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-all rounded-lg hover:bg-secondary"
                    >
                        Discard and Close
                    </button>
                </div>
            </div>
        </div>
    )
}
