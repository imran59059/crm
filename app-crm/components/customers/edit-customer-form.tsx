"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createCustomerSchema, type CreateCustomerFormData } from "@/lib/validations/customers"
import type { Customer } from "@/lib/types/customers"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Building2, Globe, Users, DollarSign, MapPin, Briefcase } from "lucide-react"

interface EditCustomerFormProps {
    customer: Customer;
    onSubmit: (data: CreateCustomerFormData) => void;
    onCancel: () => void;
    isPending: boolean;
}

export function EditCustomerForm({
    customer,
    onSubmit,
    onCancel,
    isPending
}: EditCustomerFormProps) {
    const {
        register,
        handleSubmit,
        formState: { errors },
        reset
    } = useForm<CreateCustomerFormData>({
        resolver: zodResolver(createCustomerSchema),
        defaultValues: {
            name: customer.name || '',
            industry: customer.industry || '',
            website: customer.website || '',
            employees: customer.employees ?? undefined,
            revenue: customer.revenue ?? undefined,
            address: customer.address || '',
            city: customer.city || '',
            country: customer.country || '',
        },
    })

    // Sync form with customer data if it changes
    useEffect(() => {
        if (customer) {
            reset({
                name: customer.name || '',
                industry: customer.industry || '',
                website: customer.website || '',
                employees: customer.employees ?? undefined,
                revenue: customer.revenue ?? undefined,
                address: customer.address || '',
                city: customer.city || '',
                country: customer.country || '',
            })
        }
    }, [customer, reset])

    return (
        <form id="edit-customer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-8 pb-10">
            {/* Section 1: Basic Information */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                        <Building2 className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Basic Information</h3>
                </div>

                <div className="grid gap-6">
                    <div className="space-y-2.5">
                        <Label htmlFor="edit_name" className="text-sm font-medium">
                            Customer Name <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="edit_name"
                            {...register("name")}
                            className="focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                            placeholder="Enter customer name"
                            disabled={isPending}
                        />
                        {errors.name && (
                            <p className="text-[10px] font-medium text-destructive mt-1">{errors.name.message}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_website" className="text-sm font-medium">Website URL</Label>
                            <div className="relative group">
                                <Globe className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="edit_website"
                                    {...register("website")}
                                    className="pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    placeholder="https://example.com"
                                    disabled={isPending}
                                />
                            </div>
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_industry" className="text-sm font-medium">Industry</Label>
                            <div className="relative group">
                                <Briefcase className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="edit_industry"
                                    {...register("industry")}
                                    className="pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    placeholder="e.g. Technology"
                                    disabled={isPending}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 2: Size & Revenue */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                        <Users className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Size & Revenue</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2.5">
                        <Label htmlFor="edit_employees" className="text-sm font-medium">Number of Employees</Label>
                        <div className="relative group">
                            <Users className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-emerald-500 transition-colors" />
                            <Input
                                id="edit_employees"
                                type="number"
                                {...register("employees", { valueAsNumber: true })}
                                className="pl-11 focus-visible:ring-emerald-500 transition-all bg-muted/5 border-muted-foreground/20"
                                placeholder="100"
                                disabled={isPending}
                            />
                        </div>
                    </div>
                    <div className="space-y-2.5">
                        <Label htmlFor="edit_revenue" className="text-sm font-medium">Annual Revenue ($)</Label>
                        <div className="relative group">
                            <DollarSign className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-emerald-500 transition-colors" />
                            <Input
                                id="edit_revenue"
                                type="number"
                                {...register("revenue", { valueAsNumber: true })}
                                className="pl-11 focus-visible:ring-emerald-500 transition-all bg-muted/5 border-muted-foreground/20"
                                placeholder="1,000,000"
                                disabled={isPending}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 3: Location */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-600">
                        <MapPin className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Location</h3>
                </div>

                <div className="grid gap-6">
                    <div className="space-y-2.5">
                        <Label htmlFor="edit_address" className="text-sm font-medium">Street Address</Label>
                        <Input
                            id="edit_address"
                            {...register("address")}
                            className="focus-visible:ring-red-500 transition-all bg-muted/5 border-muted-foreground/20"
                            placeholder="123 Business Way"
                            disabled={isPending}
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_city" className="text-sm font-medium">City</Label>
                            <Input
                                id="edit_city"
                                {...register("city")}
                                className="focus-visible:ring-red-500 transition-all bg-muted/5 border-muted-foreground/20"
                                placeholder="San Francisco"
                                disabled={isPending}
                            />
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_country" className="text-sm font-medium">Country</Label>
                            <Input
                                id="edit_country"
                                {...register("country")}
                                className="focus-visible:ring-red-500 transition-all bg-muted/5 border-muted-foreground/20"
                                placeholder="USA"
                                disabled={isPending}
                            />
                        </div>
                    </div>
                </div>
            </section>
        </form>
    )
}
