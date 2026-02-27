"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Loader2, Building2, Globe, Users, DollarSign, MapPin } from "lucide-react"
import { createCompanySchema, type CreateCompanyFormData } from "@/lib/validations/companies"
import { companiesApi } from "@/lib/api/companies"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import type { Company } from "@/lib/types/companies"

interface EditCompanyDialogProps {
    open: boolean
    onClose: () => void
    onSuccess: () => void
    company: Company | null
}

export function EditCompanyDialog({
    open,
    onClose,
    onSuccess,
    company
}: EditCompanyDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm<CreateCompanyFormData>({
        resolver: zodResolver(createCompanySchema),
        defaultValues: {
            name: '',
            industry: '',
            website: '',
            employees: undefined,
            revenue: undefined,
            address: '',
            city: '',
            country: '',
        },
    })

    // Populate form when company/open changes
    useEffect(() => {
        if (open && company) {
            reset({
                name: company.name || '',
                industry: company.industry || '',
                website: company.website || '',
                employees: company.employees || undefined,
                revenue: company.revenue || undefined,
                address: company.address || '',
                city: company.city || '',
                country: company.country || '',
            })
        }
    }, [open, company, reset])

    const onSubmit = async (data: CreateCompanyFormData) => {
        if (!company) return

        try {
            setIsSubmitting(true)

            // Clean data for API
            const cleanData = {
                ...data,
                industry: data.industry || undefined,
                website: data.website || undefined,
                address: data.address || undefined,
                city: data.city || undefined,
                country: data.country || undefined,
                employees: (data.employees !== undefined && !isNaN(data.employees)) ? data.employees : undefined,
                revenue: (data.revenue !== undefined && !isNaN(data.revenue)) ? data.revenue : undefined,
            }

            await companiesApi.update(company.id, cleanData as any)
            toast.success("Company updated successfully!")
            onSuccess()
            onClose()
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to update company")
            console.error(error)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleClose = () => {
        onClose()
    }

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-none shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent flex items-center gap-2">
                        <Building2 className="text-blue-600" size={24} />
                        Edit Company
                    </DialogTitle>
                    <DialogDescription>Update company profile information</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 mt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Company Name */}
                        <div className="space-y-2 col-span-1 md:col-span-2">
                            <Label htmlFor="edit_name" className="text-sm font-semibold flex items-center gap-2">
                                <Building2 size={14} className="text-muted-foreground" />
                                Company Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="edit_name"
                                {...register("name")}
                                placeholder="Acme Corporation"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20 py-5"
                            />
                            {errors.name && (
                                <p className="text-xs text-destructive">{errors.name.message}</p>
                            )}
                        </div>

                        {/* Website */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_website" className="text-sm font-semibold flex items-center gap-2">
                                <Globe size={14} className="text-muted-foreground" />
                                Website
                            </Label>
                            <Input
                                id="edit_website"
                                {...register("website")}
                                placeholder="https://example.com"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                            {errors.website && (
                                <p className="text-xs text-destructive">{errors.website.message}</p>
                            )}
                        </div>

                        {/* Industry */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_industry" className="text-sm font-semibold flex items-center gap-2">
                                <Building2 size={14} className="text-muted-foreground" />
                                Industry
                            </Label>
                            <Input
                                id="edit_industry"
                                {...register("industry")}
                                placeholder="Technology, Finance, etc."
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                        </div>

                        {/* Employees */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_employees" className="text-sm font-semibold flex items-center gap-2">
                                <Users size={14} className="text-muted-foreground" />
                                Employees
                            </Label>
                            <Input
                                id="edit_employees"
                                type="number"
                                {...register("employees", { valueAsNumber: true })}
                                placeholder="100"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                        </div>

                        {/* Revenue */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_revenue" className="text-sm font-semibold flex items-center gap-2">
                                <DollarSign size={14} className="text-muted-foreground" />
                                Annual Revenue ($)
                            </Label>
                            <Input
                                id="edit_revenue"
                                type="number"
                                {...register("revenue", { valueAsNumber: true })}
                                placeholder="1000000"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                        </div>

                        {/* City */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_city" className="text-sm font-semibold flex items-center gap-2">
                                <MapPin size={14} className="text-muted-foreground" />
                                City
                            </Label>
                            <Input
                                id="edit_city"
                                {...register("city")}
                                placeholder="San Francisco"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                        </div>

                        {/* Country */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_country" className="text-sm font-semibold flex items-center gap-2">
                                <MapPin size={14} className="text-muted-foreground" />
                                Country
                            </Label>
                            <Input
                                id="edit_country"
                                {...register("country")}
                                placeholder="USA"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                        </div>

                        {/* Address */}
                        <div className="space-y-2 col-span-1 md:col-span-2">
                            <Label htmlFor="edit_address" className="text-sm font-semibold flex items-center gap-2">
                                <MapPin size={14} className="text-muted-foreground" />
                                Street Address
                            </Label>
                            <Input
                                id="edit_address"
                                {...register("address")}
                                placeholder="123 Business Way, Suite 100"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-6">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={handleClose}
                            disabled={isSubmitting}
                            className="rounded-xl hover:bg-slate-100 font-semibold"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 px-8 py-6 h-auto"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                "Update Company"
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
