"use client"

import { useTickets, useDeleteTicket } from "@/hooks/queries/use-tickets"
import type { Ticket } from "@/lib/types/tickets"
import { Badge } from "@/components/ui/badge"
import { Loader2, TicketIcon, Trash2 } from "lucide-react"

interface TicketsTableProps {
    onSelect: (ticketId: string) => void
}

export function TicketsTable({ onSelect }: TicketsTableProps) {
    const { data: tickets = [], isLoading, error } = useTickets()
    const deleteTicketMutation = useDeleteTicket()

    const handleDelete = (e: React.MouseEvent, id: string) => {
        e.stopPropagation()
        if (window.confirm("Are you sure you want to delete this ticket?")) {
            deleteTicketMutation.mutate(id)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "open": return "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
            case "in_progress": return "bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300"
            case "resolved": return "bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300"
            case "closed": return "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            default: return "bg-muted text-muted-foreground"
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "urgent": return "text-red-500 font-bold"
            case "high": return "text-orange-500 font-semibold"
            case "medium": return "text-amber-500"
            case "low": return "text-muted-foreground"
            default: return "text-muted-foreground"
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
            <div className="border border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center bg-muted/20 border-border">
                <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center mb-4">
                    <TicketIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">No tickets found</h3>
                <p className="text-muted-foreground max-w-sm font-medium">There are no tickets created yet. Use the 'Create Ticket' button to add one.</p>
            </div>
        )
    }

    return (
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-muted/50 border-b border-border text-[11px] uppercase text-muted-foreground font-black tracking-wider">
                        <tr>
                            <th className="px-6 py-4">Ticket Number</th>
                            <th className="px-6 py-4">Subject</th>
                            <th className="px-6 py-4">Customer</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-left">Priority</th>
                            <th className="px-6 py-4 text-left">Date Open</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border uppercase text-[12px] bg-background">
                        {tickets.map((ticket) => (
                            <tr 
                                key={ticket.id} 
                                className="hover:bg-muted/50 transition-colors cursor-pointer group"
                                onClick={() => onSelect(ticket.id)}
                            >
                                <td className="px-6 py-4 font-bold text-foreground">
                                    {ticket.ticket_number || 'N/A'}
                                </td>
                                <td className="px-6 py-4 text-foreground/80 max-w-[250px] truncate">
                                    <div className="font-bold">{ticket.subject}</div>
                                    {ticket.category && <div className="text-[10px] text-muted-foreground mt-1 lowercase font-black tracking-widest">{ticket.category}</div>}
                                </td>
                                <td className="px-6 py-4">
                                    {ticket.contact_first_name ? (
                                        <div>
                                            <div className="text-foreground font-bold">{ticket.contact_first_name} {ticket.contact_last_name}</div>
                                            <div className="text-[10px] text-muted-foreground mt-1 lowercase font-black tracking-widest">{ticket.contact_email}</div>
                                        </div>
                                    ) : (
                                        <span className="text-muted-foreground italic font-black">Unknown Customer</span>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    <Badge variant="secondary" className={`capitalize shadow-none border-none font-black text-[10px] py-1 px-3 ${getStatusColor(ticket.status)}`}>
                                        {ticket.status.replace('_', ' ')}
                                    </Badge>
                                </td>
                                <td className="px-6 py-4 capitalize">
                                    <span className={getPriorityColor(ticket.priority)}>
                                        {ticket.priority}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-muted-foreground font-medium">
                                    {new Date(ticket.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button 
                                        onClick={(e) => handleDelete(e, ticket.id)}
                                        disabled={deleteTicketMutation.isPending}
                                        className="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all active:scale-90 disabled:opacity-50"
                                        title="Delete Ticket"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
