"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { StickyNote, Loader2, MessageSquare, Info } from "lucide-react"
import { activitiesApi } from "@/lib/api/activities"
import { toast } from "sonner"

interface AddNoteModalProps {
    isOpen: boolean
    onClose: () => void
    leadId: string
    onSuccess: () => void
}

export function AddNoteModal({ isOpen, onClose, leadId, onSuccess }: AddNoteModalProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [note, setNote] = useState("")

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!note.trim()) {
            toast.error("Note content cannot be empty")
            return
        }

        try {
            setIsLoading(true)
            await activitiesApi.log({
                type: "Note",
                lead_id: leadId,
                subject: "Internal Note Added",
                description: note,
                occurred_at: new Date()
            })
            toast.success("Note added successfully")
            setNote("")
            onSuccess()
            onClose()
        } catch (error) {
            console.error("Failed to add note:", error)
            toast.error("Failed to save note")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent
                className="sm:max-w-[450px] p-0 overflow-hidden rounded-2xl border-none shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <form onSubmit={handleSubmit}>
                    <DialogHeader className="p-6 bg-gradient-to-r from-amber-500 to-orange-600 text-white">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                                <StickyNote size={20} className="text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-bold">Add Internal Note</DialogTitle>
                                <p className="text-amber-100 text-xs mt-1">Store important information about this lead</p>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="p-6 space-y-4 bg-card">
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex gap-3">
                            <Info className="h-5 w-5 text-amber-500 flex-shrink-0" />
                            <p className="text-[11px] text-amber-600 dark:text-amber-400 leading-relaxed font-medium">
                                Notes are internal and will only be visible to your team members in the activity timeline.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="note" className="text-xs font-bold uppercase text-muted-foreground tracking-wider flex items-center gap-1">
                                <MessageSquare size={12} className="text-amber-500" />
                                Your Note
                            </Label>
                            <Textarea
                                id="note"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Type any important details, follow-up points, or lead context here..."
                                className="min-h-[150px] border-border focus:ring-amber-500/20 text-sm leading-relaxed"
                                required
                            />
                        </div>
                    </div>

                    <DialogFooter className="p-6 bg-muted/30 border-t border-border flex items-center justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading} className="border-slate-300">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading} className="bg-amber-600 hover:bg-amber-700 text-white px-8 font-bold shadow-lg shadow-amber-100">
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                "Save Note"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
