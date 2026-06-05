"use client"

import { useState } from "react"
import { Loader2, Briefcase, Building, DollarSign, Calendar, Shield, Flag } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuthStore } from "@/lib/store/auth-store"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface CreateDealFormProps {
    onSubmit: (data: any) => void;
    availableLeads: any[];
    isPending: boolean;
}

export function CreateDealForm({
    onSubmit,
    availableLeads,
    isPending
}: CreateDealFormProps) {
    const { user } = useAuthStore()
    
    const [formData, setFormData] = useState({
        title: "",
        lead_id: "",
        amount: "",
        owner: user ? `${user.first_name} ${user.last_name}` : "",
        dueDate: "",
        priority: "medium" as "high" | "medium" | "low"
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onSubmit(formData)
    }

    return (
        <form id="create-deal-form" onSubmit={handleSubmit} className="space-y-8 pb-10">
            {/* Section 1: Deal Core Information */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                        <Briefcase className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Core Information</h3>
                </div>

                <div className="grid gap-6">
                    <div className="space-y-2.5">
                        <Label htmlFor="title" className="text-sm font-medium">
                            Deal Title <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="title"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                            placeholder="e.g. Enterprise License Agreement"
                            required
                            disabled={isPending}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="amount" className="text-sm font-medium">Deal Value ($)</Label>
                            <div className="relative group">
                                <DollarSign className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="amount"
                                    type="number"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                    className="pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    placeholder="50,000"
                                    disabled={isPending}
                                />
                            </div>
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="lead" className="text-sm font-medium">Target Lead <span className="text-destructive">*</span></Label>
                            <Select 
                                value={formData.lead_id} 
                                onValueChange={(val) => setFormData({ ...formData, lead_id: val })}
                                disabled={isPending}
                                required
                            >
                                <SelectTrigger className="w-full bg-muted/5 border-muted-foreground/20 focus:ring-blue-500">
                                    <div className="flex items-center gap-2">
                                        <Building className="h-4 w-4 text-muted-foreground/50" />
                                        <SelectValue placeholder="Select a qualified lead" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-border shadow-2xl">
                                    {availableLeads.map((lead) => (
                                        <SelectItem key={lead.id} value={lead.id} className="rounded-lg focus:bg-blue-50 focus:text-blue-600">
                                            {lead.first_name} {lead.last_name} {lead.company_name ? `(${lead.company_name})` : ""}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 2: Logistics & Priority */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                        <Calendar className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Logistics & Priority</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2.5">
                        <Label htmlFor="dueDate" className="text-sm font-medium">Expected Close Date</Label>
                        <div className="relative group">
                            <Calendar className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-emerald-500 transition-colors" />
                            <Input
                                id="dueDate"
                                type="date"
                                value={formData.dueDate}
                                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                className="pl-11 focus-visible:ring-emerald-500 transition-all bg-muted/5 border-muted-foreground/20"
                                disabled={isPending}
                            />
                        </div>
                    </div>
                    <div className="space-y-2.5">
                        <Label htmlFor="priority" className="text-sm font-medium">Priority Level</Label>
                        <Select 
                            value={formData.priority} 
                            onValueChange={(val: any) => setFormData({ ...formData, priority: val })}
                            disabled={isPending}
                        >
                            <SelectTrigger className="w-full bg-muted/5 border-muted-foreground/20 focus:ring-emerald-500">
                                <div className="flex items-center gap-2">
                                    <Flag className="h-4 w-4 text-muted-foreground/50" />
                                    <SelectValue placeholder="Select priority" />
                                </div>
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-border shadow-2xl">
                                <SelectItem value="low" className="rounded-lg focus:bg-slate-50">Low Priority</SelectItem>
                                <SelectItem value="medium" className="rounded-lg focus:bg-blue-50 focus:text-blue-600">Medium Priority</SelectItem>
                                <SelectItem value="high" className="rounded-lg focus:bg-red-50 focus:text-red-600 font-bold">High Priority</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </section>

            {/* Section 3: Assignment */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-600">
                        <Shield className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Ownership</h3>
                </div>

                <div className="space-y-2.5">
                    <Label htmlFor="owner" className="text-sm font-medium">Deal Owner</Label>
                    <div className="relative group">
                        <Shield className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-indigo-500 transition-colors" />
                        <Input
                            id="owner"
                            value={formData.owner}
                            readOnly
                            className="pl-11 bg-muted/20 border-muted-foreground/10 cursor-not-allowed italic"
                            placeholder="Assigned to you"
                        />
                    </div>
                    <p className="text-[10px] text-muted-foreground px-1">Ownership defaults to the creator of the deal.</p>
                </div>
            </section>
        </form>
    )
}
