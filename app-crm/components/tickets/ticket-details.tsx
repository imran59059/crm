"use client"

import { useState } from "react"
import { X, ArrowLeft, Mail, Phone, Calendar, Clock, User, Tag, AlertCircle, CheckCircle2, MoreVertical, Edit2, Loader2, MessageSquare, History, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTicket, useUpdateTicket, useTicketActivities } from "@/hooks/queries/use-tickets"
import { useUsers } from "@/hooks/queries/use-users"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

interface TicketDetailsProps {
  ticketId: string | null
  onClose: () => void
  isEmbedded?: boolean
}

export function TicketDetails({ ticketId, onClose, isEmbedded = false }: TicketDetailsProps) {
  const { data: ticket, isLoading, isError } = useTicket(ticketId || "")
  const { data: activities = [] } = useTicketActivities(ticketId || "")
  const { data: users = [] } = useUsers()
  const updateTicketMutation = useUpdateTicket()
  const [updateNote, setUpdateNote] = useState("")

  const [isEditingSubject, setIsEditingSubject] = useState(false)
  const [editedSubject, setEditedSubject] = useState("")
  const [isEditingCategory, setIsEditingCategory] = useState(false)
  const [editedCategory, setEditedCategory] = useState("")
  const [isEditingDescription, setIsEditingDescription] = useState(false)
  const [editedDescription, setEditedDescription] = useState("")
  const [isEditingPriority, setIsEditingPriority] = useState(false)
  const [editedPriority, setEditedPriority] = useState("")
  const [isEditingAgent, setIsEditingAgent] = useState(false)

  const handleUpdateSubject = async () => {
    if (!ticketId || !editedSubject.trim()) return
    updateTicketMutation.mutate({ 
      id: ticketId, 
      data: { subject: editedSubject } 
    }, {
      onSuccess: () => {
        setIsEditingSubject(false)
        toast.success("Subject updated")
      }
    })
  }

  const handleUpdateCategory = async () => {
    if (!ticketId || !editedCategory.trim()) return
    updateTicketMutation.mutate({ 
      id: ticketId, 
      data: { category: editedCategory } 
    }, {
      onSuccess: () => {
        setIsEditingCategory(false)
        toast.success("Category updated")
      }
    })
  }

  const handleUpdateDescription = async () => {
    if (!ticketId) return
    updateTicketMutation.mutate({ 
      id: ticketId, 
      data: { description: editedDescription } 
    }, {
      onSuccess: () => {
        setIsEditingDescription(false)
        toast.success("Description updated")
      }
    })
  }

  const handleUpdatePriority = async (newPriority: string) => {
    if (!ticketId) return
    updateTicketMutation.mutate({ 
      id: ticketId, 
      data: { priority: newPriority } 
    }, {
      onSuccess: () => {
        setIsEditingPriority(false)
        toast.success("Priority updated")
      }
    })
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!ticketId) return
    updateTicketMutation.mutate({ 
      id: ticketId, 
      data: { 
        status: newStatus,
        resolution_note: updateNote 
      } 
    })
    setUpdateNote("")
  }

  const handleAssignment = async (userId: string) => {
    if (!ticketId) return
    updateTicketMutation.mutate({ 
      id: ticketId, 
      data: { 
        assigned_to: userId,
        resolution_note: `Ticket Re-assigned.`
      } 
    }, {
      onSuccess: () => {
        setIsEditingAgent(false)
        toast.success("Assignment updated")
      }
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "open": return <AlertCircle size={16} className="text-blue-500" />
      case "in_progress": return <Clock size={16} className="text-amber-500" />
      case "resolved": return <CheckCircle2 size={16} className="text-emerald-500" />
      case "closed": return <X size={16} className="text-slate-500" />
      default: return <AlertCircle size={16} />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open": return "bg-blue-100 text-blue-700 hover:bg-blue-100"
      case "in_progress": return "bg-amber-100 text-amber-700 hover:bg-amber-100"
      case "resolved": return "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
      case "closed": return "bg-slate-100 text-slate-700 hover:bg-slate-100"
      default: return "bg-gray-100 text-gray-700 hover:bg-gray-100"
    }
  }

  if (!ticketId) return null

  return (
    <div 
      className={cn(
        isEmbedded ? "w-full h-full" : "fixed inset-0 z-50 bg-black/40 flex justify-end backdrop-blur-[2px]",
        !isEmbedded && (ticketId ? "opacity-100" : "opacity-0 pointer-events-none"),
        "transition-opacity duration-300"
      )}
      onClick={!isEmbedded ? onClose : undefined}
    >
      <div 
        className={cn(
          "bg-background flex flex-col h-full",
          isEmbedded ? "w-full" : "w-full md:max-w-2xl shadow-2xl transition-transform duration-500 ease-out",
          !isEmbedded && (ticketId ? "translate-x-0" : "translate-x-full")
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : isError || !ticket ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="bg-red-50 p-4 rounded-full mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Failed to load ticket</h3>
            <p className="text-slate-500 mt-1 max-w-xs">There was an error fetching the ticket details. Please try again later.</p>
            <Button variant="outline" className="mt-6" onClick={onClose}>Close</Button>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="p-4 border-b flex items-center justify-between bg-muted/30 shrink-0">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full h-10 w-10">
                  <ArrowLeft size={20} />
                </Button>
                <div>
                  <h2 className="text-lg font-bold text-foreground">{ticket.ticket_number}</h2>
                  <div className="flex items-center gap-2 group/category">
                    {isEditingCategory ? (
                      <div className="flex items-center gap-1">
                        <input
                          autoFocus
                          value={editedCategory}
                          onChange={(e) => setEditedCategory(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleUpdateCategory()}
                          className="text-[10px] text-foreground uppercase font-black tracking-widest bg-muted border-b border-blue-500 focus:outline-none py-0.5"
                        />
                        <button onClick={handleUpdateCategory} className="text-emerald-500 hover:text-emerald-600 transition-colors">
                          <Check size={12} strokeWidth={3} />
                        </button>
                        <button onClick={() => setIsEditingCategory(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                          <X size={12} strokeWidth={3} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest italic">{ticket.category || 'General'}</p>
                        <button 
                          onClick={() => {
                            setEditedCategory(ticket.category || 'General')
                            setIsEditingCategory(true)
                          }}
                          className="opacity-0 group-hover/category:opacity-100 transition-opacity"
                        >
                          <Edit2 size={10} className="text-muted-foreground hover:text-foreground" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={cn("px-3 py-1.5 capitalize font-bold text-[11px] shadow-sm border-none transition-all", getStatusColor(ticket.status))}>
                  <span className="mr-2">{getStatusIcon(ticket.status)}</span>
                  {ticket.status.replace('_', ' ')}
                </Badge>
                <Button variant="ghost" size="icon" className="rounded-full h-10 w-10">
                  <MoreVertical size={20} />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-8 space-y-10">
                {/* Title & Description */}
                <section>
                  <div className="flex items-center gap-3 mb-6 group/title">
                    {isEditingSubject ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          autoFocus
                          value={editedSubject}
                          onChange={(e) => setEditedSubject(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleUpdateSubject()}
                          className="text-2xl md:text-3xl font-black text-foreground leading-tight bg-muted border-b-2 border-blue-500 focus:outline-none w-full pb-1"
                        />
                        <Button 
                          size="icon" 
                          onClick={handleUpdateSubject}
                          disabled={updateTicketMutation.isPending}
                          className="h-10 w-10 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shrink-0"
                        >
                          {updateTicketMutation.isPending ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                        </Button>
                        <Button 
                          size="icon" 
                          variant="ghost"
                          onClick={() => setIsEditingSubject(false)}
                          className="h-10 w-10 rounded-full hover:bg-muted shrink-0"
                        >
                          <X size={18} className="text-muted-foreground" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <h1 className="text-2xl md:text-3xl font-black text-foreground leading-tight">{ticket.subject}</h1>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => {
                            setEditedSubject(ticket.subject)
                            setIsEditingSubject(true)
                          }}
                          className="h-10 w-10 rounded-full opacity-0 group-hover/title:opacity-100 hover:bg-muted transition-all shrink-0"
                        >
                          <Edit2 size={18} className="text-muted-foreground" />
                        </Button>
                      </>
                    )}
                  </div>

                  <div className="bg-muted/30 rounded-[2rem] p-8 border border-border shadow-inner group/desc relative">
                    {isEditingDescription ? (
                      <div className="space-y-4">
                        <Textarea
                          autoFocus
                          value={editedDescription}
                          onChange={(e) => setEditedDescription(e.target.value)}
                          className="w-full bg-background rounded-xl p-4 border-none shadow-sm min-h-[150px] text-sm md:text-base leading-relaxed text-foreground"
                        />
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => setIsEditingDescription(false)} className="rounded-lg h-9">
                            Cancel
                          </Button>
                          <Button size="sm" onClick={handleUpdateDescription} className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg h-9 px-6 shadow-sm">
                            <Check size={14} className="mr-2" />
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button 
                          onClick={() => {
                            setEditedDescription(ticket.description || "")
                            setIsEditingDescription(true)
                          }}
                          className="absolute top-4 right-4 p-2 bg-background rounded-lg shadow-sm border border-border opacity-0 group-hover/desc:opacity-100 transition-opacity hover:bg-muted"
                        >
                          <Edit2 size={14} className="text-muted-foreground" />
                        </button>
                        <p className="text-muted-foreground/90 whitespace-pre-wrap leading-relaxed text-sm md:text-base">
                          {ticket.description || "No description provided."}
                        </p>
                      </>
                    )}
                  </div>
                </section>

                <Separator className="bg-slate-100" />

                {/* Info Grid */}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-muted/20 hover:bg-muted/40 transition-colors group/agent relative">
                    <div className="p-3 bg-background rounded-xl shadow-sm group-hover/agent:shadow-md transition-shadow">
                      <User size={20} className="text-blue-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.25em]">Assigned Agent</p>
                        {!isEditingAgent && (
                          <button 
                            onClick={() => setIsEditingAgent(true)}
                            className="opacity-0 group-hover/agent:opacity-100 transition-opacity"
                          >
                            <Edit2 size={10} className="text-muted-foreground hover:text-foreground" />
                          </button>
                        )}
                      </div>

                      {isEditingAgent ? (
                        <div className="flex items-center gap-2">
                          <Select 
                            value={ticket.assigned_to || "unassigned"} 
                            onValueChange={(val) => handleAssignment(val === "unassigned" ? "" : val)}
                          >
                            <SelectTrigger className="h-8 w-full bg-background border-border rounded-lg text-xs font-bold text-foreground shadow-sm hover:border-blue-300 transition-all">
                              <SelectValue placeholder="Select Agent" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl shadow-xl border-border">
                              <SelectItem value="unassigned" className="text-muted-foreground italic">Unassigned</SelectItem>
                              {users.map((user: any) => (
                                <SelectItem key={user.id} value={user.id}>
                                  {user.first_name} {user.last_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <button onClick={() => setIsEditingAgent(false)} className="text-muted-foreground hover:text-foreground">
                            <X size={12} strokeWidth={3} />
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm font-bold text-foreground">{ticket.assigned_to_name || 'Unassigned'}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-muted/20 hover:bg-muted/40 transition-colors group">
                    <div className="p-3 bg-background rounded-xl shadow-sm group-hover:shadow-md transition-shadow">
                      <Calendar size={20} className="text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-1">Created Date</p>
                      <p className="text-sm font-bold text-foreground">
                        {new Date(ticket.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1 font-medium">{new Date(ticket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-muted/20 hover:bg-muted/40 transition-colors group/priority relative">
                    <div className="p-3 bg-background rounded-xl shadow-sm group-hover/priority:shadow-md transition-shadow">
                      <AlertCircle size={20} className="text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Priority</p>
                        {!isEditingPriority && (
                          <button 
                            onClick={() => setIsEditingPriority(true)}
                            className="opacity-0 group-hover/priority:opacity-100 transition-opacity"
                          >
                            <Edit2 size={10} className="text-muted-foreground hover:text-foreground" />
                          </button>
                        )}
                      </div>
                      
                      {isEditingPriority ? (
                        <div className="flex items-center gap-2">
                          <Select 
                            defaultValue={ticket.priority} 
                            onValueChange={handleUpdatePriority}
                          >
                            <SelectTrigger className="h-8 w-full bg-background border-border rounded-lg text-[10px] font-bold uppercase tracking-wider">
                              <SelectValue placeholder="Priority" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectContent>
                          </Select>
                          <button onClick={() => setIsEditingPriority(false)} className="text-muted-foreground hover:text-foreground">
                            <X size={12} strokeWidth={3} />
                          </button>
                        </div>
                      ) : (
                        <Badge variant="outline" className={cn(
                          "capitalize font-bold text-[10px] py-0.5 px-3 border-2 transition-all",
                          ticket.priority === 'urgent' ? "border-red-500 text-red-600 bg-red-500/10" : 
                          ticket.priority === 'high' ? "border-orange-500 text-orange-600 bg-orange-500/10" :
                          "border-border text-foreground bg-muted"
                        )}>
                          {ticket.priority}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-4 p-4 rounded-2xl bg-muted/20 hover:bg-muted/40 transition-colors group">
                    <div className="p-3 bg-background rounded-xl shadow-sm group-hover:shadow-md transition-shadow">
                      <Tag size={20} className="text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-1">Source Path</p>
                      <p className="text-sm font-bold text-foreground mt-1 capitalize flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                        {ticket.source || 'Manual'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Customer Section */}
                <section>
                  <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.25em] mb-6 pl-1">Customer Profile</h3>
                  <div className="bg-gradient-to-br from-muted to-muted/50 rounded-[2rem] p-8 text-foreground shadow-md relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 group-hover:scale-125 transition-transform duration-700"></div>
                    {ticket.contact_first_name ? (
                      <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
                        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                          <div className="h-20 w-20 rounded-2xl bg-blue-500 flex items-center justify-center text-3xl font-black shadow-lg ring-4 ring-white/10 group-hover:rotate-6 transition-all text-white">
                            {ticket.contact_first_name[0]}{ticket.contact_last_name?.[0] || ''}
                          </div>
                          <div className="text-center md:text-left">
                            <h4 className="text-xl font-bold tracking-tight">{ticket.contact_first_name} {ticket.contact_last_name}</h4>
                            <p className="text-muted-foreground font-medium text-sm mt-1">{ticket.contact_email}</p>
                            <div className="flex items-center justify-center md:justify-start gap-3 mt-4">
                              <span className="px-2 py-0.5 bg-background border border-border rounded-md text-[10px] font-bold uppercase tracking-wider">Premium Account</span>
                              <span className="px-2 py-0.5 bg-background border border-border rounded-md text-[10px] font-bold uppercase tracking-wider">Verified VIP</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <Button variant="outline" size="icon" className="rounded-xl h-12 w-12 bg-background border-border hover:bg-muted transition-all">
                            <Phone size={20} className="text-foreground" />
                          </Button>
                          <Button variant="outline" size="icon" className="rounded-xl h-12 w-12 bg-background border-border hover:bg-muted transition-all">
                            <Mail size={20} className="text-foreground" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-6 text-muted-foreground italic">No customer linked to this ticket</div>
                    )}
                  </div>
                </section>

                {/* Timeline / Update Area */}
                <section className="space-y-6 pt-4">
                  <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.25em] mb-6 pl-1">Resolution & Timeline</h3>
                  <div className="space-y-6 bg-muted/20 border-2 border-dashed border-border rounded-[2rem] p-8">
                    
                    {/* Activity History List - Premium Timeline */}
                    <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar scroll-smooth">
                      {activities.length > 0 ? (
                        activities.map((activity: any, idx: number) => {
                          const isNote = activity.type === 'Note'
                          const isCall = activity.type === 'Call'
                          const isSystem = activity.description.includes('Re-assigned') || activity.description.includes('Status updated')
                          
                          return (
                            <div key={activity.id} className="relative group">
                              {/* Timeline Connector Line */}
                              {idx !== activities.length - 1 && (
                                <div className="absolute left-[19px] top-10 bottom-[-24px] w-[2px] bg-border group-hover:bg-blue-100 dark:group-hover:bg-blue-900 transition-colors"></div>
                              )}
                              
                              <div className="flex gap-4 items-start">
                                {/* Icon Indicator */}
                                <div className={cn(
                                  "relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm border-4 border-background transition-all transform group-hover:scale-110",
                                  isNote ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 border-blue-100/50" : 
                                  isCall ? "bg-amber-50 dark:bg-amber-900/30 text-amber-600 border-amber-100/50" : 
                                  "bg-muted text-muted-foreground border-border"
                                )}>
                                  {isNote && <MessageSquare size={16} />}
                                  {isCall && <Phone size={16} />}
                                  {!isNote && !isCall && <History size={16} />}
                                </div>

                                {/* Content Card */}
                                <div className={cn(
                                  "flex-1 p-5 rounded-3xl transition-all border shadow-sm group-hover:shadow-md bg-background",
                                  idx === 0 ? "border-blue-100 dark:border-blue-900 shadow-blue-50/50 dark:shadow-none" : "border-border"
                                )}>
                                  <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                      <span className={cn(
                                        "text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest",
                                        isNote ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300" : 
                                        isCall ? "bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300" : 
                                        "bg-muted text-muted-foreground"
                                      )}>
                                        {activity.type}
                                      </span>
                                      {isSystem && (
                                        <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-foreground text-background uppercase tracking-widest">System</span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-muted-foreground font-bold text-[10px]">
                                      <Clock size={10} />
                                      {new Date(activity.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                    </div>
                                  </div>

                                  <p className={cn(
                                    "text-sm leading-relaxed",
                                    isSystem ? "text-muted-foreground italic font-medium" : "text-foreground font-semibold"
                                  )}>
                                    {activity.description}
                                  </p>

                                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
                                    <div className="flex items-center gap-2">
                                      <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-black text-muted-foreground border border-background shadow-sm overflow-hidden">
                                        {activity.avatar ? (
                                          <img src={activity.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                          activity.creator_name?.[0] || 'A'
                                        )}
                                      </div>
                                      <span className="text-[10px] font-bold text-muted-foreground hover:text-foreground transition-colors">
                                        {activity.creator_name || 'Administrator'}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )
                        })
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center bg-background/50 rounded-3xl border border-dashed border-border">
                          <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-3">
                            <History size={24} className="text-muted-foreground" />
                          </div>
                          <p className="text-[11px] font-black text-muted-foreground uppercase tracking-widest">No activity history yet</p>
                        </div>
                      )}
                    </div>


                    <Separator className="bg-border" />

                    <div className="space-y-3 pt-2">
                      <label className="text-[11px] font-black text-muted-foreground uppercase flex items-center gap-2">
                        <Edit2 size={12} />
                        Add Timeline Note
                      </label>
                      <Textarea 
                        placeholder="Log your progress or final resolution notes here..."
                        value={updateNote}
                        onChange={(e) => setUpdateNote(e.target.value)}
                        className="bg-background rounded-2xl p-5 border-none shadow-sm focus-visible:ring-blue-500/20 min-h-[120px] resize-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex-1 min-w-[200px]">
                        <Select value={ticket.status} onValueChange={handleStatusChange}>
                          <SelectTrigger className="h-12 bg-background border-none shadow-sm rounded-xl font-bold capitalize text-foreground">
                            <SelectValue placeholder="Update Status" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-border">
                            <SelectItem value="open">Mark as Open</SelectItem>
                            <SelectItem value="in_progress">Set to In Progress</SelectItem>
                            <SelectItem value="resolved">Mark as Resolved</SelectItem>
                            <SelectItem value="closed">Close Ticket</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button 
                        onClick={() => handleStatusChange(ticket.status)} 
                        disabled={updateTicketMutation.isPending || !updateNote.trim()}
                        className="h-12 bg-primary hover:bg-primary/90 text-primary-foreground px-8 rounded-xl font-bold shadow-lg transition-all active:scale-95"
                      >
                        {updateTicketMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-3" /> : <CheckCircle2 className="w-4 h-4 mr-3" />}
                        Add & Update
                      </Button>
                    </div>
                  </div>
                </section>
              </div>
            </div>
            
            {/* Footer Bottom Actions */}
            {/* <div className="p-6 bg-white border-t flex justify-end gap-3 shrink-0">
               <Button variant="outline" onClick={onClose} className="rounded-xl border-slate-200">
                  Close
               </Button>
               <Button className="bg-blue-600 hover:bg-blue-700 rounded-xl px-8 shadow-md">
                 Save Changes
               </Button>
            </div> */}
          </>
        )}
      </div>
    </div>
  )
}
