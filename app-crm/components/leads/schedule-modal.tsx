"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar as CalendarIcon, Clock, Target, FileText, Loader2, Video, MapPin } from "lucide-react"
import { activitiesApi } from "@/lib/api/activities"
import { toast } from "sonner"

interface ScheduleModalProps {
    isOpen: boolean
    onClose: () => void
    leadId: string
    onSuccess: () => void
}

export function ScheduleModal({ isOpen, onClose, leadId, onSuccess }: ScheduleModalProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [formData, setFormData] = useState({
        purpose: "Discovery Call",
        subject: "Meeting with Lead",
        startTime: "",
        duration: "30",
        location: "Google Meet",
        description: ""
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setIsLoading(true)
            await activitiesApi.log({
                type: "Meeting",
                lead_id: leadId,
                subject: `${formData.purpose}: ${formData.subject}`,
                description: `Location: ${formData.location}\n\n${formData.description}`,
                occurred_at: formData.startTime ? new Date(formData.startTime) : new Date(),
                duration_minutes: parseInt(formData.duration) || 0
            })
            toast.success("Meeting scheduled successfully")
            onSuccess()
            onClose()
        } catch (error) {
            console.error("Failed to schedule meeting:", error)
            toast.error("Failed to schedule meeting")
        } finally {
            setIsLoading(false)
        }
    }

    const handlePurposeChange = (value: string) => {
        setFormData({
            ...formData,
            purpose: value,
            subject: `Discussion regarding ${value}`
        })
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent
                className="sm:max-w-[500px] p-0 overflow-hidden rounded-2xl border-none shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <form onSubmit={handleSubmit}>
                    <DialogHeader className="p-6 bg-gradient-to-r from-indigo-600 to-violet-700 text-white">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                                <CalendarIcon size={20} className="text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-bold">Schedule Meeting</DialogTitle>
                                <p className="text-indigo-100 text-xs mt-1">Set up a time for your next discussion</p>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="p-6 space-y-5 bg-card">
                        <div className="space-y-2">
                            <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1">
                                <Target size={12} className="text-indigo-600" />
                                Purpose of Meeting
                            </Label>
                            <Select value={formData.purpose} onValueChange={handlePurposeChange}>
                                <SelectTrigger className="border-slate-200 w-full focus:ring-indigo-500/20">
                                    <SelectValue placeholder="Select purpose" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Discovery Call">Discovery Call</SelectItem>
                                    <SelectItem value="Demo">Product Demo</SelectItem>
                                    <SelectItem value="Closing">Closing / Negotiation</SelectItem>
                                    <SelectItem value="Technical">Technical Discussion</SelectItem>
                                    <SelectItem value="Follow-up">Follow-up</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="subject" className="text-xs font-bold uppercase text-slate-500 tracking-wider">Subject</Label>
                            <Input
                                id="subject"
                                value={formData.subject}
                                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                placeholder="e.g. Sales Discussion"
                                className="border-slate-200 focus:ring-indigo-500/20"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="startTime" className="text-xs font-bold uppercase text-slate-500 tracking-wider">Date & Time</Label>
                                <Input
                                    id="startTime"
                                    type="datetime-local"
                                    value={formData.startTime}
                                    onChange={(e) => {
                                        setFormData({ ...formData, startTime: e.target.value })
                                        if (e.target.value) {
                                            e.target.blur();
                                        }
                                    }}
                                    className="border-slate-200 focus:ring-indigo-500/20"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="duration" className="text-xs font-bold uppercase text-slate-500 tracking-wider">Duration (Mins)</Label>
                                <div className="relative">
                                    <Clock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <Input
                                        id="duration"
                                        type="number"
                                        value={formData.duration}
                                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                        className="pl-9 border-slate-200 focus:ring-indigo-500/20"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="location" className="text-xs font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1">
                                <Video size={12} className="text-indigo-600" />
                                Location / Link
                            </Label>
                            <Input
                                id="location"
                                value={formData.location}
                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                placeholder="e.g. Google Meet, Zoom, Office"
                                className="border-border focus:ring-primary/20"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description" className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Meeting Agenda</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="What's the goal of this meeting?"
                                className="min-h-[80px] border-border focus:ring-primary/20"
                            />
                        </div>
                    </div>

                    <DialogFooter className="p-6 bg-muted/30 border-t border-border flex items-center justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading} className="border-slate-300">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 font-bold shadow-lg shadow-indigo-100">
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Scheduling...
                                </>
                            ) : (
                                "Schedule Meeting"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
