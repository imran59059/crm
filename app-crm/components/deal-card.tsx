"use client"

import type { Deal } from "@/lib/api/deals"
import { cn } from "@/lib/utils"
import { GripVertical, ChevronRight, Lock, UserPlus, MoreVertical, Pencil, Trash2 } from "lucide-react"
import type { User } from "@/lib/types/users"
import type { Customer } from "@/lib/types/customers"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuthStore } from "@/lib/store/auth-store"
import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { toast } from "sonner"
import { dealsApi } from "@/lib/api/deals"
import { useUpdateDeal } from "@/hooks/queries/use-deals"

interface DealCardProps {
  deal: Deal
  stageId: string
  isEditable: boolean
  availableUsers?: User[]
  availableCustomers?: Customer[]
  availableLeads?: any[]
  onDragStart: (deal: Deal, stage: string) => void
  onDealClick: (deal: Deal) => void
  onAssign?: (dealId: string, userId: string) => void
  onEdit?: (deal: Deal) => void
  onDelete?: (deal: Deal) => void
  onUpdate?: () => void
}

export function DealCard({
  deal,
  stageId,
  isEditable,
  availableUsers = [],
  availableCustomers = [],
  availableLeads = [],
  onDragStart,
  onDealClick,
  onAssign,
  onEdit,
  onDelete,
  onUpdate
}: DealCardProps) {
  const { user } = useAuthStore()
  const updateDealMutation = useUpdateDeal()
  const [isInlineEditing, setIsInlineEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Helper to format date for HTML input (YYYY-MM-DD)
  const formatDateForInput = (dateStr: string | null | undefined) => {
    if (!dateStr) return ""
    try {
      const date = new Date(dateStr)
      if (isNaN(date.getTime())) return ""
      return date.toISOString().split('T')[0]
    } catch (e) {
      return ""
    }
  }

  // Local form state for inline editing
  const [formData, setFormData] = useState({
    title: deal.title,
    lead_id: deal.lead_id || "",
    amount: deal.amount,
    priority: deal.priority,
    dueDate: formatDateForInput(deal.dueDate)
  })

  // Sync state when entering edit mode or when deal updates
  useEffect(() => {
    if (isInlineEditing) {
      setFormData({
        title: deal.title,
        lead_id: deal.lead_id || "",
        amount: deal.amount,
        priority: deal.priority,
        dueDate: formatDateForInput(deal.dueDate)
      })
    }
  }, [isInlineEditing, deal])

  const getPriorityColor = (priority: string) => {
    const colors = {
      high: "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20",
      medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
      low: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
    }
    return colors[priority as keyof typeof colors] || colors.low
  }

  const isAdmin = !!(user?.role === 'Admin' || user?.is_super_admin)
  const perms = user?.permissions || []

  const canAssignAll = isAdmin || perms.includes('assign_all_deals')
  const canAssignOwn = perms.includes('assign_deal')
  const isOwner = String(deal.owner_id) === String(user?.id)
  const canAssign = canAssignAll || (canAssignOwn && isOwner)

  const canEditAll = isAdmin || perms.includes('edit_all_deals')
  const canEditOwn = perms.includes('edit_deal')
  const canEdit = canEditAll || (canEditOwn && isOwner)

  const canDeleteAll = isAdmin || perms.includes('delete_all_deals')
  const canDeleteOwn = perms.includes('delete_deal')
  const canDelete = canDeleteAll || (canDeleteOwn && isOwner)

  const handleInlineSave = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsSaving(true)
    updateDealMutation.mutate({
      id: deal.id,
      data: {
        title: formData.title,
        lead_id: formData.lead_id || undefined,
        amount: Number(formData.amount),
        priority: formData.priority as any,
        expected_close_date: formData.dueDate
      }
    }, {
      onSuccess: () => {
        setIsInlineEditing(false)
        setIsSaving(false)
        onUpdate?.()
      },
      onError: () => {
        setIsSaving(false)
      }
    })
  }

  const handleCancelInline = (e: React.MouseEvent) => {
    e.stopPropagation()
    setFormData({
      title: deal.title,
      lead_id: deal.lead_id || "",
      amount: deal.amount,
      priority: deal.priority,
      dueDate: formatDateForInput(deal.dueDate)
    })
    setIsInlineEditing(false)
  }

  if (isInlineEditing) {
    return (
      <div
        className="bg-card border-2 border-primary rounded-lg p-3 shadow-lg space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1">
          <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Title</label>
          <Input
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            className="h-8 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Target Lead</label>
          <Select
            value={formData.lead_id}
            onValueChange={(val) => setFormData(prev => ({ ...prev, lead_id: val }))}
          >
            <SelectTrigger className="h-8 text-xs w-full">
              <SelectValue placeholder="Select Lead" />
            </SelectTrigger>
            <SelectContent className="max-h-60 overflow-y-auto">
              {availableLeads.map((lead) => (
                <SelectItem key={lead.id} value={lead.id}>
                  {lead.first_name} {lead.last_name} {lead.company_name ? `(${lead.company_name})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Amount ($)</label>
            <Input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: Number(e.target.value) }))}
              className="h-8 text-sm px-2"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Priority</label>
            <Select
              value={formData.priority}
              onValueChange={(val: any) => setFormData(prev => ({ ...prev, priority: val }))}
            >
              <SelectTrigger className="h-8 text-xs w-full">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Due Date</label>
          <Input
            type="date"
            value={formData.dueDate}
            onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
            className="h-8 text-xs"
          />
        </div>

        <div className="flex gap-2 pt-1 border-t border-border mt-2">
          <Button
            variant="default"
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={handleInlineSave}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={handleCancelInline}
            disabled={isSaving}
          >
            Cancel
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div
      draggable={isEditable}
      onDragStart={() => isEditable && onDragStart(deal, stageId)}
      className={cn(
        "group bg-card border border-border rounded-lg p-4 transition-all relative",
        isEditable ? "cursor-grab active:cursor-grabbing hover:shadow-md hover:border-primary/50" : "opacity-95 cursor-default",
        !isEditable && "bg-muted/30"
      )}
    >
      {/* Header with drag handle and actions */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1" onClick={() => onDealClick(deal)}>
          <h4 className="font-medium text-foreground text-sm group-hover:text-primary transition-colors line-clamp-2 cursor-pointer">
            {deal.title}
          </h4>
          <p className="text-xs text-muted-foreground mt-1">{deal.customer}</p>
        </div>

        <div className="flex items-center gap-1">
          {(canEdit || canDelete) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1 hover:bg-muted rounded-md transition-colors opacity-0 group-hover:opacity-100">
                  <MoreVertical size={14} className="text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {canEdit && (
                  <DropdownMenuItem onClick={() => setIsInlineEditing(true)} className="gap-2">
                    <Pencil size={14} />
                    <span>Inline Edit</span>
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem
                    onClick={() => onDelete?.(deal)}
                    className="gap-2 text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <Trash2 size={14} />
                    <span>Delete Deal</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {!isEditable && !isAdmin && (
            <Lock size={14} className="text-muted-foreground/50" />
          )}
        </div>
      </div>

      {/* Amount */}
      <div className="mb-3 pb-3 border-b border-border">
        <p className="text-lg font-bold text-primary">${(deal.amount / 1000).toFixed(0)}K</p>
      </div>

      {/* Meta Info */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center justify-between">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div
                className={cn(
                  "flex items-center gap-2 group/assign px-1 py-0.5 rounded-md transition-colors",
                  canAssign ? "cursor-pointer hover:bg-muted" : "cursor-default"
                )}
              >
                <div className="relative">
                  <Avatar className="w-6 h-6 border border-border shadow-sm">
                    {deal.avatar && deal.avatar.startsWith('http') ? (
                      <AvatarImage src={deal.avatar} alt={deal.owner} />
                    ) : null}
                    <AvatarFallback className="bg-primary text-[10px] font-bold text-primary-foreground uppercase">
                      {deal.avatar?.substring(0, 2) || (deal.owner ? deal.owner.substring(0, 2) : 'U')}
                    </AvatarFallback>
                  </Avatar>
                  {canAssign && (
                    <div className="absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full p-0.5 opacity-0 group-hover/assign:opacity-100 transition-opacity">
                      <UserPlus size={8} />
                    </div>
                  )}
                </div>
                <span className="text-xs text-muted-foreground group-hover/assign:text-foreground transition-colors max-w-[100px] truncate">
                  {deal.owner}
                </span>
              </div>
            </DropdownMenuTrigger>
            {canAssign && (
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuLabel className="text-xs">Reassign Deal</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {availableUsers.map((u) => (
                  <DropdownMenuItem
                    key={u.id}
                    className="flex items-center gap-2 text-xs"
                    onClick={() => onAssign?.(deal.id, u.id)}
                    disabled={String(u.id) === String(deal.owner_id)}
                  >
                    <Avatar className="w-5 h-5">
                      {u.avatar ? <AvatarImage src={u.avatar} /> : null}
                      <AvatarFallback className="text-[8px] bg-muted uppercase">
                        {u.first_name?.[0]}{u.last_name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">{u.first_name} {u.last_name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            )}
          </DropdownMenu>
          <span className={cn("text-xs font-medium px-2 py-1 rounded", getPriorityColor(deal.priority))}>
            {deal.priority.charAt(0).toUpperCase() + deal.priority.slice(1)}
          </span>
        </div>
        <div className="flex items-center text-xs text-muted-foreground">
          <span>📅 {deal.dueDate}</span>
        </div>
      </div>

      <button
        onClick={() => onDealClick(deal)}
        className="w-full flex items-center justify-center gap-1 text-xs font-medium text-primary hover:bg-primary/10 py-2 rounded transition-colors"
      >
        View Details
        <ChevronRight size={14} />
      </button>
    </div>
  )
}
