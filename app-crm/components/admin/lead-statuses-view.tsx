"use client"

import { useState, useEffect, useRef } from "react"
import { Plus, Trash2, GripVertical, Loader2, Save, X, Palette, Info } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { statusApi, type LeadStatus } from "@/lib/api/statuses"
import { cn } from "@/lib/utils"

const STATUS_CATEGORIES = [
    { value: 'OPEN', label: 'New / Open', description: 'Leads that haven\'t been touched yet.' },
    { value: 'WORKING', label: 'Working / In Progress', description: 'Active engagement with the lead.' },
    { value: 'ON_HOLD_NURTURING', label: 'On Hold / Nurturing', description: 'Waiting for a later date to follow up.' },
    { value: 'UNQUALIFIED', label: 'Unqualified', description: 'Contacted but not currently a fit.' },
    { value: 'DISQUALIFIED', label: 'Disqualified (Dead)', description: 'Bad data or completely not interested.' },
    { value: 'CONVERTED', label: 'Converted (Success)', description: 'Lead specialized and ready for a Deal.' },
] as const;

export function LeadStatusesView() {
    const [statuses, setStatuses] = useState<LeadStatus[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [isOpen, setIsOpen] = useState(false)
    const timerRef = useRef<NodeJS.Timeout | null>(null)

    // Form state
    const [newStatus, setNewStatus] = useState({
        label: "",
        color: "#64748b",
        category: "OPEN",
        position: "last", // "first", "last", or "after:[id]"
    })

    useEffect(() => {
        fetchStatuses()
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current)
        }
    }, [])

    const fetchStatuses = async () => {
        try {
            setIsLoading(true)
            const response = await statusApi.getStatuses()
            setStatuses(response.data)
        } catch (error) {
            console.error("Failed to fetch statuses:", error)
            toast.error("Failed to load lead statuses")
        } finally {
            setIsLoading(false)
        }
    }

    const handleCreateStatus = async () => {
        if (!newStatus.label) return toast.error("Label is required")

        try {
            setIsSaving(true)

            let order_index = 1;
            if (newStatus.position === "last") {
                order_index = (statuses[statuses.length - 1]?.order_index || 0) + 1;
            } else if (newStatus.position === "first") {
                order_index = (statuses[0]?.order_index || 1) - 1;
            } else if (newStatus.position.startsWith("after:")) {
                const afterId = newStatus.position.split(":")[1];
                const afterStatus = statuses.find(s => s.id === afterId);
                order_index = (afterStatus?.order_index || 0) + 1;
            }

            await statusApi.createStatus({
                label: newStatus.label,
                color: newStatus.color,
                category: newStatus.category as any,
                order_index
            })
            toast.success("Status created successfully")
            setIsOpen(false)
            setNewStatus({ label: "", color: "#64748b", category: "OPEN", position: "last" })
            fetchStatuses()
        } catch (error) {
            console.error("Failed to create status:", error)
            toast.error("Failed to create status")
        } finally {
            setIsSaving(false)
        }
    }

    const handleToggleStatus = async (status: LeadStatus) => {
        try {
            const newActiveState = !status.is_active
            await statusApi.updateStatus(status.id, { is_active: newActiveState })
            setStatuses((prev: LeadStatus[]) => prev.map((s: LeadStatus) => s.id === status.id ? { ...s, is_active: newActiveState } : s))
            toast.success(`Status ${newActiveState ? 'enabled' : 'disabled'}`)
        } catch (error) {
            console.error("Failed to toggle status:", error)
            toast.error("Failed to update status")
        }
    }

    const handleDeleteStatus = async (status: LeadStatus) => {
        const message = status.is_global
            ? "This is a System Default status. Do you want to hide it from your list?"
            : "Are you sure you want to delete this custom status?";

        if (!confirm(message)) return

        try {
            await statusApi.deleteStatus(status.id)
            setStatuses((prev: LeadStatus[]) => prev.filter((s: LeadStatus) => s.id !== status.id))
            toast.success(status.is_global ? "System status hidden" : "Status deleted successfully")
            fetchStatuses() // Re-fetch to see it hidden vs deleted
        } catch (error) {
            console.error("Failed to delete status:", error)
            toast.error("Failed to remove status")
        }
    }

    const handleUpdateColor = async (status: LeadStatus, color: string) => {
        // 1. Update local state immediately for smooth UI
        setStatuses((prev: LeadStatus[]) => prev.map((s: LeadStatus) => s.id === status.id ? { ...s, color } : s))

        // 2. Debounce the API call
        if (timerRef.current) clearTimeout(timerRef.current)

        timerRef.current = setTimeout(async () => {
            try {
                await statusApi.updateStatus(status.id, { color })
                toast.success("Color saved", { duration: 1000 })
            } catch (error) {
                console.error("Failed to update color:", error)
                toast.error("Failed to save color")
                fetchStatuses() // Rollback on error
            }
        }, 500)
    }

    return (
        <div className="space-y-6 m-10">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Lead Pipeline</h2>
                    <p className="text-muted-foreground">Manage your sales stages and lead statuses.</p>
                </div>
                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-blue-600 hover:bg-blue-700">
                            <Plus className="mr-2 h-4 w-4" /> Add Custom Status
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add New Lead Status</DialogTitle>
                            <DialogDescription>Create a custom stage for your lead pipeline.</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="label">Status Label</Label>
                                <Input
                                    id="label"
                                    placeholder="e.g. Discovery Call"
                                    value={newStatus.label}
                                    onChange={(e) => setNewStatus({ ...newStatus, label: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="color">Status Color</Label>
                                <div className="flex gap-3 items-center">
                                    <Input
                                        id="color"
                                        type="color"
                                        className="w-12 h-10 p-1 cursor-pointer"
                                        value={newStatus.color}
                                        onChange={(e) => setNewStatus({ ...newStatus, color: e.target.value })}
                                    />
                                    <Input
                                        type="text"
                                        className="font-mono text-sm"
                                        value={newStatus.color}
                                        onChange={(e) => setNewStatus({ ...newStatus, color: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="category">Category (System Mapping)</Label>
                                <Select
                                    value={newStatus.category}
                                    onValueChange={(val) => setNewStatus({ ...newStatus, category: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Map to a system category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {STATUS_CATEGORIES.map(cat => (
                                            <SelectItem key={cat.value} value={cat.value}>
                                                <div className="flex flex-col">
                                                    <span>{cat.label}</span>
                                                    <span className="text-[10px] text-muted-foreground">{cat.description}</span>
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="position">Position</Label>
                                <Select
                                    value={newStatus.position}
                                    onValueChange={(val) => setNewStatus({ ...newStatus, position: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Where to place this status?" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="first">At the Top</SelectItem>
                                        {statuses.map(status => (
                                            <SelectItem key={status.id} value={`after:${status.id}`}>
                                                After {status.label}
                                            </SelectItem>
                                        ))}
                                        <SelectItem value="last">At the Bottom</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                            <Button onClick={handleCreateStatus} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Save Status
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid gap-4">
                {isLoading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    </div>
                ) : statuses.length === 0 ? (
                    <div className="text-center py-20 border-2 border-dashed rounded-xl bg-gray-50/50">
                        <Palette className="h-10 w-10 mx-auto text-gray-300 mb-2" />
                        <p className="text-gray-500">No statuses found. Add your first custom status!</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {statuses.map((status) => (
                            <Card
                                key={status.id}
                                className={cn(
                                    "transition-all duration-200 border-l-4",
                                    !status.is_active ? "opacity-60 bg-gray-50/50 grayscale-[0.5]" : "shadow-sm hover:shadow-md"
                                )}
                                style={{ borderLeftColor: status.color }}
                            >
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="cursor-grab active:cursor-grabbing text-gray-400">
                                            <GripVertical className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-lg">{status.label}</span>
                                                {status.is_global && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-700 font-bold uppercase tracking-wider">
                                                        System
                                                    </span>
                                                )}
                                                {!status.is_active && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-gray-200 text-gray-600 font-bold uppercase tracking-wider">
                                                        Inactive
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3 mt-1">
                                                <div
                                                    className="w-3 h-3 rounded-full"
                                                    style={{ backgroundColor: status.color }}
                                                />
                                                <span className="text-xs text-muted-foreground font-mono uppercase tracking-tighter">
                                                    {status.color}
                                                </span>
                                                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-medium">
                                                    {STATUS_CATEGORIES.find(c => c.value === status.category)?.label || status.category || 'NO CATEGORY'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="color"
                                                value={status.color}
                                                onChange={(e) => handleUpdateColor(status, e.target.value)}
                                                className="w-8 h-8 p-1 cursor-pointer border-none bg-transparent rounded-full"
                                            />
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Switch
                                                checked={status.is_active}
                                                onCheckedChange={() => handleToggleStatus(status)}
                                                className="data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-gray-300 shadow-inner"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-gray-400 hover:text-red-600 transition-colors"
                                                onClick={() => handleDeleteStatus(status)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            <Card className="bg-blue-50/30 border-blue-100 italic">
                <CardContent className="p-4 flex gap-3 text-sm text-blue-700">
                    <Info className="h-5 w-5 shrink-0" />
                    <p>
                        <strong>Note:</strong> System statuses like "New" or "Lost" cannot be deleted, but you can hide them
                        using the switch. Custom statuses can be reordered to change how they appear in the lead pipeline.
                    </p>
                </CardContent>
            </Card>
        </div >
    )
}
