"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Loader2, X } from "lucide-react"
import { createContactSchema, type CreateContactFormData } from "@/lib/validations/contacts"
import { contactsApi, contactListsApi } from "@/lib/api/contacts"
import { companiesApi } from "@/lib/api/companies"
import type { ContactList } from "@/lib/types/contacts"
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

interface CreateContactDialogProps {
    open: boolean
    onClose: () => void
    onSuccess: () => void
    selectedListId?: string
    availableLists: ContactList[]
}

export function CreateContactDialog({
    open,
    onClose,
    onSuccess,
    selectedListId,
    availableLists
}: CreateContactDialogProps) {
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
            is_vip: false,
            list_ids: selectedListId ? [selectedListId] : [],
            company_id: '',
        },
    })

    const isVip = watch("is_vip")
    const selectedListIds = watch("list_ids") || []

    // Sync list selection with selectedListId prop
    useEffect(() => {
        if (open && selectedListId && selectedListId !== "all") {
            setValue("list_ids", [selectedListId])
        } else if (open) {
            setValue("list_ids", [])
        }
    }, [open, selectedListId, setValue])

    // Fetch companies when dialog opens
    useEffect(() => {
        if (open) {
            fetchCompanies()
        }
    }, [open])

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

            await contactsApi.create(cleanData)
            toast.success("Contact created successfully!")
            reset()
            onSuccess()
            onClose()
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to create contact")
            console.error(error)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleClose = () => {
        reset()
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
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Create New Contact</DialogTitle>
                    <DialogDescription>Add a new contact to your CRM</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                        {/* First Name */}
                        <div className="space-y-2">
                            <Label htmlFor="first_name">
                                First Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="first_name"
                                {...register("first_name")}
                                placeholder="John"
                                disabled={isSubmitting}
                            />
                            {errors.first_name && (
                                <p className="text-sm text-destructive">{errors.first_name.message}</p>
                            )}
                        </div>

                        {/* Last Name */}
                        <div className="space-y-2">
                            <Label htmlFor="last_name">
                                Last Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="last_name"
                                {...register("last_name")}
                                placeholder="Doe"
                                disabled={isSubmitting}
                            />
                            {errors.last_name && (
                                <p className="text-sm text-destructive">{errors.last_name.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                        <Label htmlFor="email">
                            Email <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            {...register("email")}
                            placeholder="john.doe@example.com"
                            disabled={isSubmitting}
                        />
                        {errors.email && (
                            <p className="text-sm text-destructive">{errors.email.message}</p>
                        )}
                    </div>

                    {/* Phone */}
                    <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                            id="phone"
                            {...register("phone")}
                            placeholder="+1 (555) 123-4567"
                            disabled={isSubmitting}
                        />
                        {errors.phone && (
                            <p className="text-sm text-destructive">{errors.phone.message}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Position */}
                        <div className="space-y-2">
                            <Label htmlFor="position">Position</Label>
                            <Input
                                id="position"
                                {...register("position")}
                                placeholder="Software Engineer"
                                disabled={isSubmitting}
                            />
                            {errors.position && (
                                <p className="text-sm text-destructive">{errors.position.message}</p>
                            )}
                        </div>

                        {/* Company Select */}
                        <div className="space-y-2">
                            <Label htmlFor="company_id">Company</Label>
                            <Controller
                                name="company_id"
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        value={field.value || "none"}
                                        onValueChange={(value) => field.onChange(value === "none" ? "" : value)}
                                        disabled={isSubmitting || isLoadingCompanies}
                                    >
                                        <SelectTrigger id="company_id">
                                            <SelectValue placeholder={isLoadingCompanies ? "Loading..." : "Select company"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {companies.map((company) => (
                                                <SelectItem key={company.id} value={company.id}>
                                                    {company.name}
                                                </SelectItem>
                                            ))}
                                            {companies.length === 0 && !isLoadingCompanies && (
                                                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                                    No companies available
                                                </div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {errors.company_id && (
                                <p className="text-sm text-destructive">{errors.company_id.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Contact Lists - Multiple Selection */}
                    <div className="space-y-2">
                        <Label>Add to Contact Lists</Label>
                        <div className="border border-border rounded-lg p-3 space-y-2 max-h-40 overflow-y-auto">
                            {availableLists.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No contact lists available</p>
                            ) : (
                                availableLists
                                    .filter((l) => l.id !== "all")
                                    .map((list) => (
                                        <div key={list.id} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`list-${list.id}`}
                                                checked={selectedListIds.includes(list.id)}
                                                onCheckedChange={() => toggleListSelection(list.id)}
                                                disabled={isSubmitting}
                                            />
                                            <Label
                                                htmlFor={`list-${list.id}`}
                                                className="text-sm font-normal cursor-pointer flex-1"
                                            >
                                                {list.name}
                                                <span className="text-xs text-muted-foreground ml-2">
                                                    ({list.member_count} contacts)
                                                </span>
                                            </Label>
                                        </div>
                                    ))
                            )}
                        </div>
                        {selectedListIds.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                                Selected {selectedListIds.length} list(s)
                            </p>
                        )}
                    </div>

                    {/* VIP Checkbox */}
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="is_vip"
                            checked={isVip}
                            onCheckedChange={(checked) => setValue("is_vip", checked as boolean)}
                            disabled={isSubmitting}
                        />
                        <Label
                            htmlFor="is_vip"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                            Mark as VIP
                        </Label>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                "Create Contact"
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
