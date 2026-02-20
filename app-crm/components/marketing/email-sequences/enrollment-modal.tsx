"use client"

import { useState, useEffect } from "react"
import { X, Users, Target, Zap, Loader2 } from "lucide-react"
import { sequenceApi, Sequence } from "@/lib/api/sequences"
import { apiClient } from "@/lib/api/client"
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
    const [targetType, setTargetType] = useState<"lead" | "contact">("lead")
    const [selectedSequence, setSelectedSequence] = useState<string>("")
    const [contactLists, setContactLists] = useState<any[]>([])

    // Filters
    const [leadQuality, setLeadQuality] = useState("all")
    const [selectedListId, setSelectedListId] = useState("")

    useEffect(() => {
        if (isOpen) {
            fetchLists()
        }
    }, [isOpen])

    const fetchLists = async () => {
        try {
            setLoading(true)
            const res = await apiClient.get<any>("/contacts/lists")
            if (res.success) {
                setContactLists(res.data)
            }
        } catch (error) {
            console.error("Failed to fetch lists")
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
            } else {
                filters.list_id = selectedListId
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

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
                    <div className="flex items-center gap-2">
                        <Zap size={18} className="text-primary" />
                        <h2 className="font-semibold text-foreground">Connect Sequence</h2>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 hover:bg-secondary transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-5 space-y-6">
                    {/* Step 1: Select Sequence */}
                    <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                            <Target size={14} /> 1. Select Sequence
                        </label>
                        <select
                            value={selectedSequence}
                            onChange={(e) => setSelectedSequence(e.target.value)}
                            className="w-full rounded-lg border border-border bg-secondary/50 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                            <option value="">Choose a sequence...</option>
                            {sequences.filter(s => s.status === 'active').map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Step 2: Select Source */}
                    <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                            <Users size={14} /> 2. Select Target Group
                        </label>
                        <div className="grid grid-cols-2 gap-2 p-1 bg-secondary/50 rounded-lg">
                            <button
                                onClick={() => setTargetType("lead")}
                                className={cn(
                                    "py-2 text-xs font-medium rounded-md transition-all",
                                    targetType === "lead" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Leads
                            </button>
                            <button
                                onClick={() => setTargetType("contact")}
                                className={cn(
                                    "py-2 text-xs font-medium rounded-md transition-all",
                                    targetType === "contact" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Contacts
                            </button>
                        </div>
                    </div>

                    {/* Step 3: Filters */}
                    <div className="space-y-3 pt-2">
                        {targetType === "lead" ? (
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-muted-foreground">Lead Quality Category</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {["all", "hot", "warm", "cold"].map((q) => (
                                        <button
                                            key={q}
                                            onClick={() => setLeadQuality(q)}
                                            className={cn(
                                                "px-3 py-2 text-xs rounded-md border text-center capitalize transition-all",
                                                leadQuality === q ? "bg-primary/10 border-primary text-primary" : "border-border bg-card text-muted-foreground hover:border-muted"
                                            )}
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-muted-foreground">Select Contact List</label>
                                {loading ? (
                                    <div className="flex items-center gap-2 text-muted-foreground py-2 italic text-xs">
                                        <Loader2 size={12} className="animate-spin" /> Loading lists...
                                    </div>
                                ) : (
                                    <select
                                        value={selectedListId}
                                        onChange={(e) => setSelectedListId(e.target.value)}
                                        className="w-full rounded-lg border border-border bg-secondary/50 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                                    >
                                        <option value="">Select a list...</option>
                                        {contactLists.map(l => (
                                            <option key={l.id} value={l.id}>{l.name} ({l.member_count} members)</option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-border bg-secondary/30 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleEnroll}
                        disabled={submitting}
                        className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2 rounded-lg text-sm font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50"
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={16} className="animate-spin" /> Enrolling...
                            </>
                        ) : (
                            "Connect & Start"
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
