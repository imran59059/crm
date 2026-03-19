"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CreateTicketModal } from "@/components/tickets/create-ticket-modal"
import { TicketsTable } from "@/components/tickets/tickets-table"
import { TicketDetails } from "@/components/tickets/ticket-details"

export default function TicketsPage() {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)

    return (
        <div className="p-6 h-full flex flex-col gap-6 bg-slate-50 min-h-screen">
            <div className="flex justify-between items-center bg-white p-6 rounded-xl border shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-black">Support HUB</h1>
                    <p className="text-sm text-slate-500 mt-1 font-medium italic">Track, manage and resolve customer support requests seamlessly.</p>
                </div>
                <Button 
                    onClick={() => setIsCreateModalOpen(true)} 
                    className="bg-blue-600 hover:bg-blue-700 h-11 px-8 rounded-2xl font-bold shadow-lg transition-all active:scale-95"
                >
                    Create New Ticket
                </Button>
            </div>
            
            <div className="flex-1 overflow-hidden">
                <TicketsTable onSelect={(id) => setSelectedTicketId(id)} />
            </div>

            <CreateTicketModal 
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={() => {}}
            />

            <TicketDetails 
                ticketId={selectedTicketId}
                onClose={() => setSelectedTicketId(null)}
            />
        </div>
    )
}
