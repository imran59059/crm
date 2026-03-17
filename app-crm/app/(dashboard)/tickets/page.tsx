"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CreateTicketModal } from "@/components/tickets/create-ticket-modal"
import { TicketsTable } from "@/components/tickets/tickets-table"

export default function TicketsPage() {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

    return (
        <div className="p-6 h-full flex flex-col gap-6 bg-slate-50 min-h-screen">
            <div className="flex justify-between items-center bg-white p-6 rounded-xl border shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tickets</h1>
                    <p className="text-sm text-slate-500 mt-1">Manage and track customer support requests.</p>
                </div>
                <Button onClick={() => setIsCreateModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 h-10 px-6">
                    Create Ticket
                </Button>
            </div>
            
            <div className="flex-1">
                <TicketsTable />
            </div>

            <CreateTicketModal 
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
            />
        </div>
    )
}
