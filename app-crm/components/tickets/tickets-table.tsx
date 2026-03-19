"use client"

import { useTickets } from "@/hooks/queries/use-tickets"
import type { Ticket } from "@/lib/types/tickets"
import { Badge } from "@/components/ui/badge"
import { Loader2, TicketIcon } from "lucide-react"

interface TicketsTableProps {
    onSelect: (ticketId: string) => void
}

export function TicketsTable({ onSelect }: TicketsTableProps) {
    const { data: tickets = [], isLoading, error } = useTickets()

    const getStatusColor = (status: string) => {
        switch (status) {
            case "open": return "bg-blue-100 text-blue-700"
            case "in_progress": return "bg-amber-100 text-amber-700"
            case "resolved": return "bg-emerald-100 text-emerald-700"
            case "closed": return "bg-slate-100 text-slate-700"
            default: return "bg-gray-100 text-gray-700"
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "urgent": return "text-red-600 font-bold"
            case "high": return "text-orange-600 font-semibold"
            case "medium": return "text-amber-600"
            case "low": return "text-slate-600"
            default: return "text-slate-600"
        }
    }

    if (isLoading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        )
    }

    if (tickets.length === 0) {
        return (
            <div className="border border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center bg-slate-50">
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                    <TicketIcon className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-1">No tickets found</h3>
                <p className="text-slate-500 max-w-sm">There are no tickets created yet. Use the 'Create Ticket' button to add one.</p>
            </div>
        )
    }

    return (
        <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500 font-semibold">
                        <tr>
                            <th className="px-6 py-4">Ticket Number</th>
                            <th className="px-6 py-4">Subject</th>
                            <th className="px-6 py-4">Customer</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Priority</th>
                            <th className="px-6 py-4">Date Open</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 uppercase text-[12px] bg-slate-50">
                        {tickets.map((ticket) => (
                            <tr 
                                key={ticket.id} 
                                className="hover:bg-slate-100 transition-colors cursor-pointer group"
                                onClick={() => onSelect(ticket.id)}
                            >
                                <td className="px-6 py-4 font-medium text-slate-900">
                                    {ticket.ticket_number || 'N/A'}
                                </td>
                                <td className="px-6 py-4 text-slate-700 max-w-[250px] truncate">
                                    <div className="font-medium">{ticket.subject}</div>
                                    {ticket.category && <div className="text-xs text-slate-500 mt-1">{ticket.category}</div>}
                                </td>
                                <td className="px-6 py-4">
                                    {ticket.contact_first_name ? (
                                        <div>
                                            <div className="text-slate-900">{ticket.contact_first_name} {ticket.contact_last_name}</div>
                                            <div className="text-xs text-slate-500 mt-1">{ticket.contact_email}</div>
                                        </div>
                                    ) : (
                                        <span className="text-slate-400 italic">Unknown Customer</span>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    <Badge variant="secondary" className={`capitalize shadow-none border-none ${getStatusColor(ticket.status)}`}>
                                        {ticket.status.replace('_', ' ')}
                                    </Badge>
                                </td>
                                <td className="px-6 py-4 capitalize">
                                    <span className={getPriorityColor(ticket.priority)}>
                                        {ticket.priority}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-slate-500">
                                    {new Date(ticket.created_at).toLocaleDateString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
