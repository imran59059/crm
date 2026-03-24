"use client"

import { useState } from "react"
import { Plus, User, Mail, Phone, Building2, Briefcase, Globe, Hash, DollarSign } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface CreateLeadInput {
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    company_name?: string;
    source?: string;
    job_title?: string;
    industry?: string;
    company_size?: string;
    annual_revenue?: string;
    country?: string;
    website?: string;
}

interface CreateLeadFormProps {
    onSubmit: (data: CreateLeadInput) => Promise<void>;
    onCancel: () => void;
    sourceOptions: string[];
    isPending: boolean;
}

export function CreateLeadForm({ onSubmit, onCancel, sourceOptions, isPending }: CreateLeadFormProps) {
    const [formData, setFormData] = useState<CreateLeadInput>({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        company_name: "",
        source: "",
        job_title: "",
        industry: "",
        company_size: "",
        annual_revenue: "",
        country: "",
        website: "",
    })

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.first_name || !formData.last_name || !formData.email) {
            toast.error("Please fill in all required fields")
            return
        }
        onSubmit(formData)
    }

    const handleChange = (field: keyof CreateLeadInput, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    return (
        <form id="create-lead-form" onSubmit={handleFormSubmit} className="space-y-8 pb-10">
            {/* Section 1: Basic Information */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                        <User className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Basic Information</h3>
                </div>

                <div className="grid gap-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="first_name" className="text-sm font-medium">
                                First Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="first_name"
                                className="focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                value={formData.first_name}
                                onChange={(e) => handleChange("first_name", e.target.value)}
                                placeholder="Enter first name"
                                disabled={isPending}
                            />
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="last_name" className="text-sm font-medium">
                                Last Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="last_name"
                                className="focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                value={formData.last_name}
                                onChange={(e) => handleChange("last_name", e.target.value)}
                                placeholder="Enter last name"
                                disabled={isPending}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="email" className="text-sm font-medium">
                                Email Address <span className="text-destructive">*</span>
                            </Label>
                            <div className="relative group">
                                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="email"
                                    type="email"
                                    className="pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    value={formData.email}
                                    onChange={(e) => handleChange("email", e.target.value)}
                                    placeholder="john@example.com"
                                    disabled={isPending}
                                />
                            </div>
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="phone" className="text-sm font-medium">Phone Number</Label>
                            <div className="relative group">
                                <Phone className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="phone"
                                    type="tel"
                                    className="pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    value={formData.phone}
                                    onChange={(e) => handleChange("phone", e.target.value)}
                                    placeholder="+1 (555) 000-0000"
                                    disabled={isPending}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 2: Professional Details */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-600">
                        <Briefcase className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Professional Details</h3>
                </div>

                <div className="grid gap-6">
                    <div className="space-y-2.5">
                        <Label htmlFor="job_title" className="text-sm font-medium">Job Title</Label>
                        <Input
                            id="job_title"
                            className="focus-visible:ring-purple-500 transition-all bg-muted/5 border-muted-foreground/20"
                            value={formData.job_title}
                            onChange={(e) => handleChange("job_title", e.target.value)}
                            placeholder="e.g. Sales Manager"
                            disabled={isPending}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="source" className="text-sm font-medium">Lead Source</Label>
                            <Select
                                value={formData.source}
                                onValueChange={(value) => handleChange("source", value)}
                                disabled={isPending}
                            >
                                <SelectTrigger className="w-full focus:ring-purple-500 bg-muted/5 border-muted-foreground/20 transition-all">
                                    <SelectValue placeholder="Select source" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sourceOptions.map((source) => (
                                        <SelectItem key={source} value={source}>
                                            {source}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="industry" className="text-sm font-medium">Industry</Label>
                            <Input
                                id="industry"
                                className="focus-visible:ring-purple-500 transition-all bg-muted/5 border-muted-foreground/20"
                                value={formData.industry}
                                onChange={(e) => handleChange("industry", e.target.value)}
                                placeholder="e.g. Technology"
                                disabled={isPending}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 3: Company Insights */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                        <Building2 className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Company Insights</h3>
                </div>

                <div className="grid gap-6">
                    <div className="space-y-2.5">
                        <Label htmlFor="company_name" className="text-sm font-medium">Company Name</Label>
                        <div className="relative group">
                            <Building2 className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-emerald-500 transition-colors" />
                            <Input
                                id="company_name"
                                className="pl-11 focus-visible:ring-emerald-500 transition-all bg-muted/5 border-muted-foreground/20"
                                value={formData.company_name}
                                onChange={(e) => handleChange("company_name", e.target.value)}
                                placeholder="Enter company name"
                                disabled={isPending}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="country" className="text-sm font-medium">Country / Region</Label>
                            <div className="relative group">
                                <Globe className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-emerald-500 transition-colors" />
                                <Input
                                    id="country"
                                    className="pl-11 focus-visible:ring-emerald-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    value={formData.country}
                                    onChange={(e) => handleChange("country", e.target.value)}
                                    placeholder="e.g. United States"
                                    disabled={isPending}
                                />
                            </div>
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="website" className="text-sm font-medium">Company Website</Label>
                            <Input
                                id="website"
                                className="focus-visible:ring-emerald-500 transition-all font-mono text-xs bg-muted/5 border-muted-foreground/20"
                                value={formData.website}
                                onChange={(e) => handleChange("website", e.target.value)}
                                placeholder="https://example.com"
                                disabled={isPending}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="company_size" className="text-sm font-medium">Company Size</Label>
                            <Select
                                value={formData.company_size}
                                onValueChange={(value) => handleChange("company_size", value)}
                                disabled={isPending}
                            >
                                <SelectTrigger className="focus:ring-emerald-500 bg-muted/5 border-muted-foreground/20 transition-all">
                                    <div className="flex items-center gap-2">
                                        <Hash className="h-3.5 w-3.5 text-muted-foreground/50" />
                                        <SelectValue placeholder="Select size" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1-10">1-10 Employees</SelectItem>
                                    <SelectItem value="11-50">11-50 Employees</SelectItem>
                                    <SelectItem value="51-200">51-200 Employees</SelectItem>
                                    <SelectItem value="201-500">201-500 Employees</SelectItem>
                                    <SelectItem value="500+">500+ Employees</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="annual_revenue" className="text-sm font-medium">Annual Revenue</Label>
                            <div className="relative group">
                                <DollarSign className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-emerald-500 transition-colors" />
                                <Input
                                    id="annual_revenue"
                                    className="pl-11 focus-visible:ring-emerald-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    value={formData.annual_revenue}
                                    onChange={(e) => handleChange("annual_revenue", e.target.value)}
                                    placeholder="e.g. $1M - $5M"
                                    disabled={isPending}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </form>
    )
}
