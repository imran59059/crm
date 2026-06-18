"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Loader2, Ticket as TicketIcon, ChevronsUpDown, Check, User, Tag, AlertCircle, Phone, Mail, Globe } from "lucide-react"
import { contactsApi } from "@/lib/api/contacts"
import { cn } from "@/lib/utils"
import type { Contact } from "@/lib/types/contacts"
import type { CreateTicketInput } from "@/lib/types/tickets"

interface CreateTicketFormProps {
    onSubmit: (data: CreateTicketInput) => void;
    isPending: boolean;
}

export function CreateTicketForm({ onSubmit, isPending }: CreateTicketFormProps) {
    const [contacts, setContacts] = useState<Contact[]>([])

    const { register, handleSubmit, control, setValue } = useForm<CreateTicketInput>({
        defaultValues: {
            subject: "",
            description: "",
            contact_id: "",
            priority: "medium",
            status: "open",
            category: "Technical Issue",
            source: "Phone Call"
        }
    })

    useEffect(() => {
        fetchContacts()
    }, [])

    const fetchContacts = async () => {
        try {
            const res = await contactsApi.getAll()
            if (res?.data) {
                setContacts(res.data)
            }
        } catch (error) {
            console.error("Failed to load contacts", error)
        }
    }

    return (
        <form id="create-ticket-form" onSubmit={handleSubmit(onSubmit)} className="space-y-8 pb-10">
            {/* Section 1: Customer Info */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600">
                        <User className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Customer Information</h3>
                </div>

                <div className="space-y-4">
                    <div className="space-y-2.5">
                        <Label className="text-sm font-medium">Customer / Contact <span className="text-destructive">*</span></Label>
                        <Controller
                            name="contact_id"
                            control={control}
                            rules={{ required: true }}
                            render={({ field }) => (
                                <Popover modal={true}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            disabled={isPending}
                                            className={cn(
                                                "w-full justify-between bg-muted/10 border-border font-normal hover:bg-muted/20 min-h-12 rounded-xl",
                                                !field.value && "text-muted-foreground"
                                            )}
                                        >
                                            {field.value
                                                ? (() => {
                                                    const selected = contacts.find((contact) => contact.id === field.value);
                                                    return selected ? `${selected.first_name} ${selected.last_name || ''} (${selected.email})` : "Select a customer";
                                                })()
                                                : "Search & select a customer"}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 rounded-xl border-border shadow-2xl" align="start">
                                        <Command>
                                            <CommandInput placeholder="Search customer by name or email..." className="h-12 border-none focus:ring-0" />
                                            <CommandList className="max-h-[300px] overflow-y-auto p-1">
                                                <CommandEmpty className="p-4 text-sm text-center text-muted-foreground">No customer found.</CommandEmpty>
                                                <CommandGroup>
                                                    {contacts.map((contact) => (
                                                        <CommandItem
                                                            value={`${contact.first_name} ${contact.last_name || ''} ${contact.email}`}
                                                            key={contact.id}
                                                            onSelect={() => {
                                                                setValue("contact_id", contact.id)
                                                            }}
                                                            className="rounded-lg p-3 cursor-pointer focus:bg-accent focus:text-accent-foreground"
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    contact.id === field.value
                                                                        ? "opacity-100"
                                                                        : "opacity-0"
                                                                )}
                                                            />
                                                            <div className="flex flex-col">
                                                                <span className="font-bold">{contact.first_name} {contact.last_name || ''}</span>
                                                                <span className="text-[10px] opacity-70 italic">{contact.email}</span>
                                                            </div>
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            )}
                        />
                    </div>
                </div>
            </section>

            {/* Section 2: Ticket Details */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-600">
                        <Tag className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Issue Details</h3>
                </div>

                <div className="space-y-5">
                    <div className="space-y-2.5">
                        <Label className="text-sm font-medium">Subject <span className="text-destructive">*</span></Label>
                        <Input
                            {...register("subject", { required: true })}
                            disabled={isPending}
                            placeholder="Brief summary of the issue"
                            className="bg-muted/10 border-border focus-visible:ring-primary min-h-12 rounded-xl"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label className="text-sm font-medium">Priority</Label>
                            <Controller
                                name="priority"
                                control={control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                                        <SelectTrigger className="bg-muted/10 border-border focus:ring-primary min-h-12 rounded-xl text-foreground">
                                            <div className="flex items-center gap-2">
                                                <AlertCircle className="h-4 w-4 text-orange-500" />
                                                <SelectValue placeholder="Priority" />
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-border shadow-2xl">
                                            <SelectItem value="low" className="rounded-lg focus:bg-muted">Low</SelectItem>
                                            <SelectItem value="medium" className="rounded-lg focus:bg-muted">Medium</SelectItem>
                                            <SelectItem value="high" className="rounded-lg focus:bg-orange-500/10 focus:text-orange-600">High</SelectItem>
                                            <SelectItem value="urgent" className="rounded-lg focus:bg-red-500/10 focus:text-red-600 font-black">Urgent</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>

                        <div className="space-y-2.5">
                            <Label className="text-sm font-medium">Category</Label>
                            <Controller
                                name="category"
                                control={control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                                        <SelectTrigger className="bg-muted/10 border-border focus:ring-primary min-h-12 rounded-xl text-foreground">
                                            <div className="flex items-center gap-2">
                                                <Globe className="h-4 w-4 text-blue-500" />
                                                <SelectValue placeholder="Category" />
                                            </div>
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-border shadow-2xl">
                                            <SelectItem value="Technical Issue" className="rounded-lg focus:bg-muted">Technical Issue</SelectItem>
                                            <SelectItem value="Billing/Payment" className="rounded-lg focus:bg-muted">Billing/Payment</SelectItem>
                                            <SelectItem value="General Inquiry" className="rounded-lg focus:bg-muted">General Inquiry</SelectItem>
                                            <SelectItem value="Feature Request" className="rounded-lg focus:bg-muted">Feature Request</SelectItem>
                                            <SelectItem value="Onboarding" className="rounded-lg focus:bg-muted">Onboarding</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                    </div>

                    <div className="space-y-2.5">
                        <Label className="text-sm font-medium">Description</Label>
                        <Textarea
                            {...register("description")}
                            disabled={isPending}
                            placeholder="Provide detailed information about the issue or request..."
                            className="min-h-[180px] bg-muted/10 border-border focus-visible:ring-primary resize-none rounded-2xl p-4 shadow-inner text-foreground placeholder:text-muted-foreground"
                        />
                    </div>
                </div>
            </section>

            {/* Section 3: Extra Meta */}
            <section className="space-y-6">
                <div className="flex items-center gap-3 pb-3 border-b border-muted/50">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                        <Globe className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground/80">Source & Lifecycle</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2.5">
                        <Label className="text-sm font-medium">Source</Label>
                        <Controller
                            name="source"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                                    <SelectTrigger className="bg-muted/10 border-border focus:ring-primary min-h-12 rounded-xl text-foreground">
                                        <div className="flex items-center gap-2">
                                            <Phone className="h-4 w-4 text-emerald-500" />
                                            <SelectValue placeholder="Source" />
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-border shadow-2xl">
                                        <SelectItem value="Phone Call" className="rounded-lg focus:bg-muted">Phone Call</SelectItem>
                                        <SelectItem value="WhatsApp" className="rounded-lg focus:bg-muted">WhatsApp</SelectItem>
                                        <SelectItem value="Email" className="rounded-lg focus:bg-muted">Email</SelectItem>
                                        <SelectItem value="Walk-in" className="rounded-lg focus:bg-muted">Direct/Walk-in</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    <div className="space-y-2.5">
                        <Label className="text-sm font-medium">Initial Status</Label>
                        <Controller
                            name="status"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                                    <SelectTrigger className="bg-muted/10 border-border focus:ring-primary min-h-12 rounded-xl text-foreground">
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-border shadow-2xl">
                                        <SelectItem value="open" className="rounded-lg focus:bg-muted">Open</SelectItem>
                                        <SelectItem value="in_progress" className="rounded-lg focus:bg-muted">In Progress</SelectItem>
                                        <SelectItem value="resolved" className="rounded-lg focus:bg-muted">Resolved</SelectItem>
                                        <SelectItem value="closed" className="rounded-lg focus:bg-muted">Closed</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                </div>
            </section>
        </form>
    )
}
