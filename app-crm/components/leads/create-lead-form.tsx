"use client"

import { useState } from "react"
import { Plus, User, Mail, Phone, Building2, Briefcase, Globe, Hash, DollarSign } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { useUsers } from "@/hooks/queries/use-users"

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
    owner_id?: string;
}

interface CreateLeadFormProps {
    onSubmit: (data: CreateLeadInput) => Promise<void>;
    onCancel: () => void;
    sourceOptions: string[];
    isPending: boolean;
}

export function CreateLeadForm({ onSubmit, onCancel, sourceOptions, isPending }: CreateLeadFormProps) {
    const { data: users = [] } = useUsers()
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
        owner_id: "",
    })
    const [errors, setErrors] = useState<Partial<Record<keyof CreateLeadInput, string>>>({})

    const validateForm = () => {
        const newErrors: Partial<Record<keyof CreateLeadInput, string>> = {}

        if (!formData.first_name.trim()) newErrors.first_name = "First name is required"
        if (!formData.last_name.trim()) newErrors.last_name = "Last name is required"

        const hasEmail = formData.email.trim().length > 0
        const hasPhone = formData.phone?.trim()?.length && formData.phone.trim().length > 0

        if (!hasEmail && !hasPhone) {
            newErrors.email = "Either email or phone is required"
            newErrors.phone = "Either email or phone is required"
        }

        if (hasEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Please enter a valid email address"
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (validateForm()) {
            onSubmit(formData).catch((error: any) => {
                // If the error has a message that looks like it's for a specific field
                // we could potentially map it here, but for now we rely on the parent toast
                // or specific logic passed down.
            })
        } else {
            toast.error("Please fill in all required fields")
        }
    }

    const handleChange = (field: keyof CreateLeadInput, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
        setErrors(prev => {
            const newErrors = { ...prev }
            if (field === 'email' || field === 'phone') {
                if (newErrors.email === "Either email or phone is required") delete newErrors.email
                if (newErrors.phone === "Either email or phone is required") delete newErrors.phone
            }
            delete newErrors[field]
            return newErrors
        })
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
                                className={cn(
                                    "focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20",
                                    errors.first_name && "border-destructive focus-visible:ring-destructive"
                                )}
                                value={formData.first_name}
                                onChange={(e) => handleChange("first_name", e.target.value)}
                                placeholder="Enter first name"
                                disabled={isPending}
                            />
                            {errors.first_name && (
                                <p className="text-[11px] font-medium text-destructive animate-in fade-in slide-in-from-top-1">
                                    {errors.first_name}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="last_name" className="text-sm font-medium">
                                Last Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="last_name"
                                className={cn(
                                    "focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20",
                                    errors.last_name && "border-destructive focus-visible:ring-destructive"
                                )}
                                value={formData.last_name}
                                onChange={(e) => handleChange("last_name", e.target.value)}
                                placeholder="Enter last name"
                                disabled={isPending}
                            />
                            {errors.last_name && (
                                <p className="text-[11px] font-medium text-destructive animate-in fade-in slide-in-from-top-1">
                                    {errors.last_name}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="email" className="text-sm font-medium flex items-center justify-between">
                                <span>Email Address</span>
                                <span className="text-[10px] text-muted-foreground font-normal">Either Email or Phone required</span>
                            </Label>
                            <div className="relative group">
                                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="email"
                                    type="email"
                                    className={cn(
                                        "pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20",
                                        errors.email && "border-destructive focus-visible:ring-destructive"
                                    )}
                                    value={formData.email}
                                    onChange={(e) => handleChange("email", e.target.value)}
                                    placeholder="john@example.com"
                                    disabled={isPending}
                                />
                            </div>
                            {errors.email && (
                                <p className="text-[11px] font-medium text-destructive animate-in fade-in slide-in-from-top-1">
                                    {errors.email}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="phone" className="text-sm font-medium flex items-center justify-between">
                                <span>Phone Number</span>
                                <span className="text-[10px] text-muted-foreground font-normal">Either Email or Phone required</span>
                            </Label>
                            <div className="relative group">
                                <Phone className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="phone"
                                    type="tel"
                                    className={cn(
                                        "pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20",
                                        errors.phone && "border-destructive focus-visible:ring-destructive"
                                    )}
                                    value={formData.phone}
                                    onChange={(e) => handleChange("phone", e.target.value)}
                                    placeholder="+1 (555) 000-0000"
                                    disabled={isPending}
                                />
                            </div>
                            {errors.phone && (
                                <p className="text-[11px] font-medium text-destructive animate-in fade-in slide-in-from-top-1">
                                    {errors.phone}
                                </p>
                            )}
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
                                <SelectTrigger className="w-full focus:ring-emerald-500 bg-muted/5 border-muted-foreground/20 transition-all">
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

            {/* Section 4: Assignment */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                        <User className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Lead Assignment</h3>
                </div>

                <div className="grid gap-6">
                    <div className="space-y-2.5">
                        <Label htmlFor="owner_id" className="text-sm font-medium">Assign To (Owner)</Label>
                        <Select
                            value={formData.owner_id}
                            onValueChange={(value) => handleChange("owner_id", value)}
                            disabled={isPending}
                        >
                            <SelectTrigger className="w-full focus:ring-emerald-500 bg-muted/5 border-muted-foreground/20 transition-all">
                                <SelectValue placeholder="Select user to assign..." />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map((user: any) => (
                                    <SelectItem key={user.id} value={user.id}>
                                        {user.first_name} {user.last_name || ""} ({user.email})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </section>
        </form>
    )
}
