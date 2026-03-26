"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Loader2, Ticket as TicketIcon, ChevronsUpDown, Check } from "lucide-react"
import { useCreateTicket } from "@/hooks/queries/use-tickets"
import { contactsApi } from "@/lib/api/contacts"
import { cn } from "@/lib/utils"
import type { Contact } from "@/lib/types/contacts"
import type { CreateTicketInput } from "@/lib/types/tickets"

interface CreateTicketModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess?: () => void
}

export function CreateTicketModal({ isOpen, onClose, onSuccess }: CreateTicketModalProps) {
    const [contacts, setContacts] = useState<Contact[]>([])
    const createTicket = useCreateTicket()

    const { register, handleSubmit, control, reset, setValue } = useForm<CreateTicketInput>({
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
        if (isOpen) {
            fetchContacts()
        }
    }, [isOpen])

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

    const onSubmit = async (data: CreateTicketInput) => {
        createTicket.mutate(data, {
            onSuccess: () => {
                reset()
                onSuccess?.()
                onClose()
            }
        })
    }

    const isLoading = createTicket.isPending

    return (
        <Sheet open={isOpen} onOpenChange={onClose}>
            <SheetContent 
                side="right" 
                className="w-full sm:max-w-[500px] md:max-w-[700px] p-0 flex flex-col border-none shadow-2xl bg-slate-50 overflow-hidden"
            >
                <SheetHeader className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                            <TicketIcon size={20} className="text-white" />
                        </div>
                        <div>
                            <SheetTitle className="text-xl font-bold text-foreground">Create New Ticket</SheetTitle>
                            <SheetDescription className="text-blue-100 text-xs mt-1">
                                Record details for support requested by customer
                            </SheetDescription>
                        </div>
                    </div>
                </SheetHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
                    <div className="p-6 overflow-y-auto flex-1 h-full">
                        <div className="space-y-6">
                            
                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Customer / Contact *</Label>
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
                                                    className={cn(
                                                        "w-full justify-between bg-white border-slate-200 font-normal hover:bg-slate-50",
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
                                            <PopoverContent className="w-[450px] p-0 pointer-events-auto" align="start">
                                                <Command>
                                                    <CommandInput placeholder="Search customer by name or email..." />
                                                    <CommandList className="max-h-[300px] overflow-y-auto">
                                                        <CommandEmpty>No customer found.</CommandEmpty>
                                                        <CommandGroup>
                                                            {contacts.map((contact) => (
                                                                <CommandItem
                                                                    value={`${contact.first_name} ${contact.last_name || ''} ${contact.email}`}
                                                                    key={contact.id}
                                                                    onSelect={() => {
                                                                        setValue("contact_id", contact.id)
                                                                    }}
                                                                >
                                                                    <Check
                                                                        className={cn(
                                                                            "mr-2 h-4 w-4",
                                                                            contact.id === field.value
                                                                                ? "opacity-100"
                                                                                : "opacity-0"
                                                                        )}
                                                                    />
                                                                    {contact.first_name} {contact.last_name || ''} 
                                                                    <span className="text-muted-foreground ml-2 text-xs">({contact.email})</span>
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

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Subject *</Label>
                                <Input
                                    {...register("subject", { required: true })}
                                    placeholder="Brief summary of the issue"
                                    className="bg-white border-slate-200 focus:ring-blue-500/20"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Status</Label>
                                    <Controller
                                        name="status"
                                        control={control}
                                        render={({ field }) => (
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="w-full bg-white border-slate-200 focus:ring-blue-500/20">
                                                    <SelectValue placeholder="Status" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="open">Open</SelectItem>
                                                    <SelectItem value="in_progress">In Progress</SelectItem>
                                                    <SelectItem value="resolved">Resolved</SelectItem>
                                                    <SelectItem value="closed">Closed</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Priority</Label>
                                    <Controller
                                        name="priority"
                                        control={control}
                                        render={({ field }) => (
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="w-full min-w-0 bg-card border-slate-200 focus:ring-blue-500/20">
                                                    <SelectValue className="w-full" placeholder="Priority" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="low">Low</SelectItem>
                                                    <SelectItem value="medium">Medium</SelectItem>
                                                    <SelectItem value="high">High</SelectItem>
                                                    <SelectItem value="urgent">Urgent</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Category</Label>
                                    <Controller
                                        name="category"
                                        control={control}
                                        render={({ field }) => (
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="w-full bg-white border-slate-200 focus:ring-blue-500/20">
                                                    <SelectValue placeholder="Category" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Technical Issue">Technical Issue</SelectItem>
                                                    <SelectItem value="Billing/Payment">Billing/Payment</SelectItem>
                                                    <SelectItem value="General Inquiry">General Inquiry</SelectItem>
                                                    <SelectItem value="Feature Request">Feature Request</SelectItem>
                                                    <SelectItem value="Onboarding">Onboarding</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Source</Label>
                                    <Controller
                                        name="source"
                                        control={control}
                                        render={({ field }) => (
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="w-full bg-white border-slate-200 focus:ring-blue-500/20">
                                                    <SelectValue placeholder="Source" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Phone Call">Phone Call</SelectItem>
                                                    <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                                                    <SelectItem value="Email">Email</SelectItem>
                                                    <SelectItem value="Walk-in">Direct/Walk-in</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Description</Label>
                                <Textarea
                                    {...register("description")}
                                    placeholder="Provide detailed information about the issue or request..."
                                    className="min-h-[220px] bg-white border-slate-200 focus:ring-blue-500/20 resize-none"
                                />
                            </div>

                        </div>
                    </div>

                    <SheetFooter className="p-6 bg-white border-t shrink-0 flex flex-row items-center justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading} className="border-slate-300">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 text-white px-8">
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                "Create Ticket"
                            )}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    )
}
