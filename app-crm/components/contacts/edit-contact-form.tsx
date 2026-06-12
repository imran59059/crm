"use client"

import { useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createContactSchema, type CreateContactFormData } from "@/lib/validations/contacts"
import { useCustomers } from "@/hooks/queries/use-customers"
import type { Contact, ContactList } from "@/lib/types/contacts"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { User, Mail, Phone, Building2, Briefcase, Hash } from "lucide-react"
import { cn } from "@/lib/utils"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

interface EditContactFormProps {
    contact: Contact;
    onSubmit: (data: CreateContactFormData) => void;
    onCancel: () => void;
    availableLists: ContactList[];
    isPending: boolean;
}

export function EditContactForm({
    contact,
    onSubmit,
    onCancel,
    availableLists,
    isPending
}: EditContactFormProps) {
    const { data: customers = [], isLoading: isLoadingCustomers } = useCustomers()

    const {
        register,
        handleSubmit,
        formState: { errors },
        setValue,
        watch,
        control,
        reset
    } = useForm<CreateContactFormData>({
        resolver: zodResolver(createContactSchema),
        defaultValues: {
            first_name: contact.first_name || '',
            last_name: contact.last_name || '',
            email: contact.email || '',
            phone: contact.phone || '',
            position: contact.position || '',
            is_vip: contact.is_vip || false,
            list_ids: contact.list_ids || [],
            customer_id: contact.customer_id || '',
        },
    })

    // Sync form with contact data if it changes
    useEffect(() => {
        if (contact) {
            reset({
                first_name: contact.first_name || '',
                last_name: contact.last_name || '',
                email: contact.email || '',
                phone: contact.phone || '',
                position: contact.position || '',
                is_vip: contact.is_vip || false,
                list_ids: contact.list_ids || [],
                customer_id: contact.customer_id || '',
            })
        }
    }, [contact, reset])

    const isVip = watch("is_vip")
    const selectedListIds = watch("list_ids") || []

    const toggleListSelection = (listId: string) => {
        const currentLists = selectedListIds || []
        const newLists = currentLists.includes(listId)
            ? currentLists.filter((id: string) => id !== listId)
            : [...currentLists, listId]
        setValue("list_ids", newLists)
    }

    return (
        <form id="edit-contact-form" onSubmit={handleSubmit(onSubmit)} className="space-y-8 pb-10">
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
                            <Label htmlFor="edit_first_name" className="text-sm font-medium">
                                First Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="edit_first_name"
                                {...register("first_name")}
                                className="focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                placeholder="Enter first name"
                                disabled={isPending}
                            />
                            {errors.first_name && (
                                <p className="text-[10px] font-medium text-destructive mt-1">{errors.first_name.message}</p>
                            )}
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_last_name" className="text-sm font-medium">
                                Last Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="edit_last_name"
                                {...register("last_name")}
                                className="focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                placeholder="Enter last name"
                                disabled={isPending}
                            />
                            {errors.last_name && (
                                <p className="text-[10px] font-medium text-destructive mt-1">{errors.last_name.message}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_email" className="text-sm font-medium">
                                Email Address <span className="text-destructive">*</span>
                            </Label>
                            <div className="relative group">
                                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="edit_email"
                                    type="email"
                                    {...register("email")}
                                    className="pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
                                    placeholder="john@example.com"
                                    disabled={isPending}
                                />
                            </div>
                            {errors.email && (
                                <p className="text-[10px] font-medium text-destructive mt-1">{errors.email.message}</p>
                            )}
                        </div>
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_phone" className="text-sm font-medium">Phone Number</Label>
                            <div className="relative group">
                                <Phone className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/50 group-focus-within:text-blue-500 transition-colors" />
                                <Input
                                    id="edit_phone"
                                    type="tel"
                                    {...register("phone")}
                                    className="pl-11 focus-visible:ring-blue-500 transition-all bg-muted/5 border-muted-foreground/20"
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
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                        <Briefcase className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Professional Details</h3>
                </div>

                <div className="grid gap-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label htmlFor="edit_position" className="text-sm font-medium">Position / Job Title</Label>
                            <Input
                                id="edit_position"
                                {...register("position")}
                                className="focus-visible:ring-emerald-500 transition-all bg-muted/5 border-muted-foreground/20"
                                placeholder="e.g. Software Engineer"
                                disabled={isPending}
                            />
                        </div>

                        <div className="space-y-2.5">
                            <Label htmlFor="edit_customer_id" className="text-sm font-medium">Customer</Label>
                            <Controller
                                name="customer_id"
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        value={field.value || "none"}
                                        onValueChange={(value) => field.onChange(value === "none" ? "" : value)}
                                        disabled={isPending || isLoadingCustomers}
                                    >
                                        <SelectTrigger className="focus:ring-emerald-500 bg-muted/5 border-muted-foreground/20 transition-all">
                                            <div className="flex items-center gap-2">
                                                <Building2 className="h-3.5 w-3.5 text-muted-foreground/50" />
                                                <SelectValue placeholder={isLoadingCustomers ? "Loading..." : "Select customer"} />
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {customers.map((customer) => (
                                                <SelectItem key={customer.id} value={customer.id}>
                                                    {customer.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 3: Lists & Tags */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600">
                        <Hash className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Categorization</h3>
                </div>

                <div className="space-y-6">
                    <div className="space-y-3">
                        <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Contact Lists</Label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-muted/20 border border-border/50 rounded-xl">
                            {availableLists.length === 0 ? (
                                <p className="text-xs text-muted-foreground italic col-span-2 py-2">No lists available</p>
                            ) : (
                                availableLists
                                    .filter((l) => l.id !== "all")
                                    .map((list) => (
                                        <div 
                                            key={list.id} 
                                            className={cn(
                                                "flex items-center space-x-3 p-2 rounded-lg transition-colors border border-transparent",
                                                selectedListIds.includes(list.id) ? "bg-white border-border shadow-sm" : "hover:bg-white/50"
                                            )}
                                        >
                                            <Checkbox
                                                id={`edit-list-${list.id}`}
                                                checked={selectedListIds.includes(list.id)}
                                                onCheckedChange={() => toggleListSelection(list.id)}
                                                disabled={isPending}
                                                className="data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
                                            />
                                            <Label
                                                htmlFor={`edit-list-${list.id}`}
                                                className="text-xs font-semibold cursor-pointer flex-1 py-1"
                                            >
                                                {list.name}
                                                <span className="text-[10px] text-muted-foreground ml-2">
                                                    ({list.member_count})
                                                </span>
                                            </Label>
                                        </div>
                                    ))
                            )}
                        </div>
                    </div>

                    <div className="flex items-center space-x-3 p-4 bg-yellow-500/5 rounded-xl border border-yellow-500/10">
                        <Checkbox
                            id="edit_is_vip"
                            checked={isVip}
                            onCheckedChange={(checked) => setValue("is_vip", checked as boolean)}
                            disabled={isPending}
                            className="h-5 w-5 data-[state=checked]:bg-yellow-500 data-[state=checked]:border-yellow-500"
                        />
                        <div className="space-y-0.5">
                            <Label
                                htmlFor="edit_is_vip"
                                className="text-xs font-bold text-yellow-700 dark:text-yellow-500 cursor-pointer"
                            >
                                Mark as VIP Contact
                            </Label>
                            <p className="text-[10px] text-yellow-600/60 font-medium">Visible with a special badge in contact lists</p>
                        </div>
                    </div>
                </div>
            </section>
        </form>
    )
}
