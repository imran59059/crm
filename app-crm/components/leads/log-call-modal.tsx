"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Phone, Clock, FileText, Target, Calendar as CalendarIcon, Loader2 } from "lucide-react"
import { activitiesApi } from "@/lib/api/activities"
import { toast } from "sonner"

interface LogCallModalProps {
    isOpen: boolean
    onClose: () => void
    leadId: string
    onSuccess: () => void
}

export function LogCallModal({ isOpen, onClose, leadId, onSuccess }: LogCallModalProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [formData, setFormData] = useState({
        subject: "Follow up call",
        direction: "Outbound" as "Inbound" | "Outbound",
        outcome: "Connected",
        duration: "5",
        description: "",
        nextFollowUp: ""
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setIsLoading(true)
            await activitiesApi.log({
                type: "Call",
                lead_id: leadId,
                subject: formData.subject,
                description: formData.description,
                call_direction: formData.direction,
                call_outcome: formData.outcome,
                duration_minutes: parseInt(formData.duration) || 0,
                next_follow_up: formData.nextFollowUp ? new Date(formData.nextFollowUp) : undefined,
                occurred_at: new Date()
            })
            toast.success("Call logged successfully")
            onSuccess()
            onClose()
        } catch (error) {
            console.error("Failed to log call:", error)
            toast.error("Failed to log call data")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent
                className="sm:max-w-[500px] p-0 overflow-hidden rounded-2xl border-none shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <form onSubmit={handleSubmit}>
                    <DialogHeader className="p-6 bg-primary/80 text-white">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                                <Phone size={20} className="text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-bold">Log a Call</DialogTitle>
                                <p className="text-primary-foreground/80 text-xs mt-1">Record details of your conversation</p>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="p-6 space-y-5 bg-card">
                        <div className="space-y-2">
                            <Label htmlFor="subject" className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Call Subject</Label>
                            <Input
                                id="subject"
                                value={formData.subject}
                                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                placeholder="e.g. Product Demo, Initial Discovery"
                                className="border-border focus:ring-primary/20"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Call Type</Label>
                                <Select
                                    value={formData.direction}
                                    onValueChange={(v: any) => setFormData({ ...formData, direction: v })}
                                >
                                    <SelectTrigger className="border-border w-full">
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Outbound">Outbound</SelectItem>
                                        <SelectItem value="Inbound">Inbound</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Duration (Mins)</Label>
                                <div className="relative">
                                    <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="number"
                                        value={formData.duration}
                                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                        className="pl-9 border-border"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Call Outcome</Label>
                            <Select
                                value={formData.outcome}
                                onValueChange={(v) => setFormData({ ...formData, outcome: v })}
                            >
                                <SelectTrigger className="border-border w-full">
                                    <SelectValue placeholder="Select outcome" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Connected">Connected</SelectItem>
                                    <SelectItem value="Busy">Busy</SelectItem>
                                    <SelectItem value="Voicemail">Voicemail</SelectItem>
                                    <SelectItem value="Wrong Number">Wrong Number</SelectItem>
                                    <SelectItem value="No Answer">No Answer</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description" className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Notes / Summary</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Describe the discussion..."
                                className="min-h-[100px] border-border focus:ring-primary/20"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="nextFollowUp" className="text-xs font-bold uppercase text-muted-foreground tracking-wider flex items-center gap-2">
                                <CalendarIcon size={12} className="text-primary" />
                                Next Follow-up
                            </Label>
                            <Input
                                id="nextFollowUp"
                                type="datetime-local"
                                value={formData.nextFollowUp}
                                onChange={(e) => setFormData({ ...formData, nextFollowUp: e.target.value })}
                                className="border-border focus:ring-primary/20"
                            />
                        </div>
                    </div>

                    <DialogFooter className="p-6 bg-muted/30 border-t border-border flex items-center justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading} className="border-border">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading} className="bg-primary/80 hover:bg-primary/50 text-white px-8 font-bold group">
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Logging...
                                </>
                            ) : (
                                "Log Call"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
