"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CreateTicketForm } from "@/components/tickets/create-ticket-form"
import { TicketsTable } from "@/components/tickets/tickets-table"
import { TicketDetails } from "@/components/tickets/ticket-details"
import { useDrawerStore } from "@/hooks/use-drawer-store"
import { useCreateTicket } from "@/hooks/queries/use-tickets"
import { Loader2, Plus } from "lucide-react"
import type { CreateTicketInput } from "@/lib/types/tickets"

export default function TicketsPage() {
    const { openDrawer, closeDrawer } = useDrawerStore()
    const createTicket = useCreateTicket()

    const handleShowDetails = (id: string) => {
        openDrawer({
            title: "Support Ticket",
            description: "View and manage support request",
            size: "xl",
            content: (
                <TicketDetails 
                    ticketId={id}
                    onClose={closeDrawer}
                    isEmbedded={true}
                />
            )
        })
    }

    const handleOpenCreateForm = () => {
        openDrawer({
            title: "Create New Ticket",
            description: "Record details for support requested by customer",
            size: "xl",
            footer: (
                <div className="flex items-center gap-3 w-full">
                    <Button
                        variant="outline"
                        onClick={closeDrawer}
                        className="flex-1 rounded-xl font-bold py-6"
                    >
                        Discard
                    </Button>
                    <Button
                        form="create-ticket-form"
                        type="submit"
                        disabled={createTicket.isPending}
                        className="flex-1 rounded-xl bg-primary hover:bg-primary/80 text-primary-foreground font-bold py-6 shadow-lg shadow-primary/20"
                    >
                        {createTicket.isPending ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Creating...
                            </>
                        ) : (
                            <>
                                <Plus className="h-4 w-4 mr-2" />
                                Create Ticket
                            </>
                        )}
                    </Button>
                </div>
            ),
            content: (
                <CreateTicketForm
                    isPending={createTicket.isPending}
                    onSubmit={(data: CreateTicketInput) => {
                        createTicket.mutate(data, {
                            onSuccess: () => {
                                closeDrawer()
                            }
                        })
                    }}
                />
            )
        })
    }

    return (
        <div className="p-6 h-full flex flex-col gap-6 bg-background min-h-screen">
            <div className="flex justify-between items-center bg-card p-6 rounded-xl border border-border shadow-sm">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground uppercase tracking-widest">Support HUB</h1>
                    <p className="text-sm text-muted-foreground mt-1 font-medium italic">Track, manage and resolve customer support requests seamlessly.</p>
                </div>
                <Button 
                    onClick={handleOpenCreateForm} 
                    className="bg-primary hover:bg-primary/80 h-11 px-8 rounded-2xl font-bold shadow-lg transition-all active:scale-95"
                >
                    Create New Ticket
                </Button>
            </div>
            
            <div className="flex-1 overflow-hidden">
                <TicketsTable onSelect={handleShowDetails} />
            </div>
        </div>
    )
}
