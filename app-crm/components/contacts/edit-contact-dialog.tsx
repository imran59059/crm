"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { createContactSchema, type CreateContactFormData } from "@/lib/validations/contacts"
import { contactsApi } from "@/lib/api/contacts"
import { companiesApi } from "@/lib/api/companies"
import type { Contact, ContactList } from "@/lib/types/contacts"
import type { Company } from "@/lib/types/companies"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

interface EditContactDialogProps {
    open: boolean
    onClose: () => void
    onSuccess: () => void
    contact: Contact | null
    availableLists: ContactList[]
}

export function EditContactDialog({
    open,
    onClose,
    onSuccess,
    contact,
    availableLists
}: EditContactDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [companies, setCompanies] = useState<Company[]>([])
    const [isLoadingCompanies, setIsLoadingCompanies] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
        setValue,
        watch,
        control,
    } = useForm<CreateContactFormData>({
        resolver: zodResolver(createContactSchema),
        defaultValues: {
            first_name: '',
            last_name: '',
            email: '',
            phone: '',
            position: '',
            is_vip: false,
            list_ids: [],
            company_id: '',
        },
    })

    const isVip = watch("is_vip")
    const selectedListIds = watch("list_ids") || []

    // Populate form when contact/open changes
    useEffect(() => {
        if (open && contact) {
            reset({
                first_name: contact.first_name || '',
                last_name: contact.last_name || '',
                email: contact.email || '',
                phone: contact.phone || '',
                position: contact.position || '',
                is_vip: contact.is_vip || false,
                list_ids: contact.list_ids || [],
                company_id: contact.company_id || '',
            })
            fetchCompanies()
        }
    }, [open, contact, reset])

    const fetchCompanies = async () => {
        try {
            setIsLoadingCompanies(true)
            const response = await companiesApi.getAll()
            setCompanies(response.data)
        } catch (error) {
            console.error("Failed to load companies:", error)
        } finally {
            setIsLoadingCompanies(false)
        }
    }

    const onSubmit = async (data: CreateContactFormData) => {
        if (!contact) return

        try {
            setIsSubmitting(true)

            // Clean up empty optional fields
            const cleanData = {
                ...data,
                phone: data.phone || undefined,
                position: data.position || undefined,
                company_id: data.company_id || undefined,
                list_ids: data.list_ids?.length ? data.list_ids : undefined,
            }

            await contactsApi.update(contact.id, cleanData)
            toast.success("Contact updated successfully!")
            onSuccess()
            onClose()
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to update contact")
            console.error(error)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleClose = () => {
        onClose()
    }

    const toggleListSelection = (listId: string) => {
        const currentLists = selectedListIds || []
        const newLists = currentLists.includes(listId)
            ? currentLists.filter(id => id !== listId)
            : [...currentLists, listId]
        setValue("list_ids", newLists)
    }

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-none shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                        Edit Contact
                    </DialogTitle>
                    <DialogDescription>Update contact information</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                        {/* First Name */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_first_name">
                                First Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="edit_first_name"
                                {...register("first_name")}
                                placeholder="John"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                            {errors.first_name && (
                                <p className="text-sm text-destructive">{errors.first_name.message}</p>
                            )}
                        </div>

                        {/* Last Name */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_last_name">
                                Last Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="edit_last_name"
                                {...register("last_name")}
                                placeholder="Doe"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                            {errors.last_name && (
                                <p className="text-sm text-destructive">{errors.last_name.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                        <Label htmlFor="edit_email">
                            Email <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="edit_email"
                            type="email"
                            {...register("email")}
                            placeholder="john.doe@example.com"
                            disabled={isSubmitting}
                            className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                        />
                        {errors.email && (
                            <p className="text-sm text-destructive">{errors.email.message}</p>
                        )}
                    </div>

                    {/* Phone */}
                    <div className="space-y-2">
                        <Label htmlFor="edit_phone">Phone</Label>
                        <Input
                            id="edit_phone"
                            {...register("phone")}
                            placeholder="+1 (555) 123-4567"
                            disabled={isSubmitting}
                            className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Position */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_position">Position</Label>
                            <Input
                                id="edit_position"
                                {...register("position")}
                                placeholder="Software Engineer"
                                disabled={isSubmitting}
                                className="rounded-xl border-slate-200 focus:ring-blue-500/20"
                            />
                        </div>

                        {/* Company Select */}
                        <div className="space-y-2">
                            <Label htmlFor="edit_company_id">Company</Label>
                            <Controller
                                name="company_id"
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        value={field.value || "none"}
                                        onValueChange={(value) => field.onChange(value === "none" ? "" : value)}
                                        disabled={isSubmitting || isLoadingCompanies}
                                    >
                                        <SelectTrigger id="edit_company_id" className="rounded-xl border-slate-200">
                                            <SelectValue placeholder={isLoadingCompanies ? "Loading..." : "Select company"} />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-border/50">
                                            <SelectItem value="none">None</SelectItem>
                                            {companies.map((company) => (
                                                <SelectItem key={company.id} value={company.id}>
                                                    {company.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                    </div>

                    {/* Contact Lists - Multiple Selection */}
                    <div className="space-y-2">
                        <Label>Contact Lists</Label>
                        <div className="border border-border rounded-2xl p-4 space-y-2 max-h-40 overflow-y-auto bg-muted/30">
                            {availableLists.length === 0 ? (
                                <p className="text-sm text-muted-foreground italic">No lists available</p>
                            ) : (
                                availableLists
                                    .filter((l) => l.id !== "all")
                                    .map((list) => (
                                        <div key={list.id} className="flex items-center space-x-3 p-1 rounded-lg hover:bg-white/50 transition-colors">
                                            <Checkbox
                                                id={`edit-list-${list.id}`}
                                                checked={selectedListIds.includes(list.id)}
                                                onCheckedChange={() => toggleListSelection(list.id)}
                                                disabled={isSubmitting}
                                                className="rounded-md border-slate-300"
                                            />
                                            <Label
                                                htmlFor={`edit-list-${list.id}`}
                                                className="text-sm font-medium cursor-pointer flex-1"
                                            >
                                                {list.name}
                                                <span className="text-[10px] text-muted-foreground ml-2 px-1.5 py-0.5 bg-white border border-border rounded-full">
                                                    {list.member_count}
                                                </span>
                                            </Label>
                                        </div>
                                    ))
                            )}
                        </div>
                    </div>

                    {/* VIP Checkbox */}
                    <div className="flex items-center space-x-3 p-3 bg-amber-50 rounded-2xl border border-amber-100/50">
                        <Checkbox
                            id="edit_is_vip"
                            checked={isVip}
                            onCheckedChange={(checked) => setValue("is_vip", checked as boolean)}
                            disabled={isSubmitting}
                            className="border-amber-300 data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
                        />
                        <Label
                            htmlFor="edit_is_vip"
                            className="text-sm font-semibold text-amber-900 cursor-pointer"
                        >
                            Mark as VIP Contact
                        </Label>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-3 pt-6">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={handleClose}
                            disabled={isSubmitting}
                            className="rounded-xl hover:bg-slate-100"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 px-6"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Updating...
                                </>
                            ) : (
                                "Update Contact"
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
