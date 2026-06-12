"use client"

import type React from "react"

import { DealCard } from "./deal-card"
import type { Deal } from "@/lib/api/deals"
import { Plus, Edit2, Check, X } from "lucide-react"
import { useAuthStore } from "@/lib/store/auth-store"
import type { User } from "@/lib/types/users"
import type { Customer } from "@/lib/types/customers"

interface DealColumnProps {
  stageId: string
  title: string
  deals: Deal[]
  color: string
  stageValue: number
  availableUsers?: User[]
  availableCustomers?: Customer[]
  availableLeads?: any[]
  onDragStart: (deal: Deal, stage: string) => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (stage: string) => void
  onDealClick: (deal: Deal) => void
  onAddDeal: () => void
  onEditStage: () => void
  isEditingStage: boolean
  editingStageName: string
  onSaveEditStage: () => void
  onCancelEditStage: () => void
  onEditingStageName: (name: string) => void
  onAssign?: (dealId: string, userId: string) => void
  onEditDeal?: (deal: Deal) => void
  onDeleteDeal?: (deal: Deal) => void
  onUpdateDeal?: () => void
}

export function DealColumn({
  stageId,
  title,
  deals,
  color,
  stageValue,
  onDragStart,
  onDragOver,
  onDrop,
  onDealClick,
  onAddDeal,
  onEditStage,
  isEditingStage,
  editingStageName,
  onSaveEditStage,
  onCancelEditStage,
  onEditingStageName,
  onAssign,
  onEditDeal,
  onDeleteDeal,
  onUpdateDeal,
  availableUsers = [],
  availableCustomers = [],
  availableLeads = []
}: DealColumnProps) {
  const { user } = useAuthStore()

  return (
    <div className="w-80 flex flex-col gap-4 flex-shrink-0">
      {/* Column Header */}
      <div className="flex items-center justify-between group">
        <div className="flex items-center gap-2 flex-1">
          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${color}`}></div>
          {isEditingStage ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editingStageName}
                onChange={(e) => onEditingStageName(e.target.value)}
                className="px-2 py-1 border border-border rounded text-sm bg-background text-foreground"
                autoFocus
              />
              <button onClick={onSaveEditStage} className="p-1 hover:bg-muted rounded">
                <Check size={16} className="text-primary" />
              </button>
              <button onClick={onCancelEditStage} className="p-1 hover:bg-muted rounded">
                <X size={16} className="text-destructive" />
              </button>
            </div>
          ) : (
            <>
              <h3 className="font-semibold text-foreground">{title}</h3>
              {(user?.is_super_admin || user?.permissions?.includes('edit_stage')) && (
                <button
                  onClick={onEditStage}
                  className="p-1 opacity-0 group-hover:opacity-100 hover:bg-muted rounded transition-all"
                  title="Edit stage name"
                >
                  <Edit2 size={14} className="text-muted-foreground" />
                </button>
              )}
            </>
          )}
          <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded">{deals.length}</span>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-foreground">${(stageValue / 1000).toFixed(0)}K</p>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={onDragOver}
        onDrop={() => onDrop(stageId)}
        className="flex-1 bg-card rounded-lg border border-border p-4 space-y-3 min-h-96"
      >
        {deals.map((deal) => {
          const isAdmin = !!(user?.role === 'Admin' || user?.is_super_admin)
          const perms = user?.permissions || []

          // Explicitly check for MOVING permissions
          const canMoveAll = isAdmin || perms.includes('manage_all_deals') || perms.includes('edit_all_deals')
          const canMoveOwn = perms.includes('move_own_deals') || perms.includes('edit_deal')

          const currentUserId = user ? String(user.id) : null
          const isOwner = String(deal.owner_id) === currentUserId

          // Movable if: Admin OR has global move rights OR has own move rights and is the owner
          const isEditable = canMoveAll || (canMoveOwn && isOwner)

          return (
            <DealCard
              key={deal.id}
              deal={deal}
              stageId={stageId}
              isEditable={isEditable}
              availableUsers={availableUsers}
              availableCustomers={availableCustomers}
              availableLeads={availableLeads}
              onDragStart={onDragStart}
              onDealClick={onDealClick}
              onAssign={onAssign}
              onEdit={onEditDeal}
              onDelete={onDeleteDeal}
              onUpdate={onUpdateDeal}
            />
          )
        })}
        {deals.length === 0 && (
          <div className="flex items-center justify-center mt-54 text-center">
            <p className="text-sm text-muted-foreground">No deals yet</p>
          </div>
        )}

        {/* Add Deal Button */}
        {(user?.is_super_admin || user?.permissions?.includes('create_deal')) && (
          <button
            onClick={onAddDeal}
            className="w-full flex items-center justify-center gap-2 py-2 text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-muted/30 rounded transition-colors mt-2 border border-dashed border-2 bg-background cursor-pointer "
          >
            <Plus size={16} />
            <span className="text-sm font-medium">Add Deal</span>
          </button>
        )}
      </div>
    </div >
  )
}
