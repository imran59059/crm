"use client"

import type React from "react"

import { DealCard } from "./deal-card"
import type { Deal } from "./kanban-board"
import { Plus, Edit2, Check, X } from "lucide-react"

interface DealColumnProps {
  stageId: string
  title: string
  deals: Deal[]
  color: string
  stageValue: number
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
}: DealColumnProps) {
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
                <Check size={16} className="text-green-600" />
              </button>
              <button onClick={onCancelEditStage} className="p-1 hover:bg-muted rounded">
                <X size={16} className="text-red-600" />
              </button>
            </div>
          ) : (
            <>
              <h3 className="font-semibold text-foreground">{title}</h3>
              <button
                onClick={onEditStage}
                className="p-1 opacity-0 group-hover:opacity-100 hover:bg-muted rounded transition-all"
                title="Edit stage name"
              >
                <Edit2 size={14} className="text-muted-foreground" />
              </button>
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
        {deals.map((deal) => (
          <DealCard key={deal.id} deal={deal} stageId={stageId} onDragStart={onDragStart} onDealClick={onDealClick} />
        ))}

        {deals.length === 0 && (
          <div className="flex items-center justify-center h-96 text-center">
            <p className="text-sm text-muted-foreground">No deals yet</p>
          </div>
        )}

        {/* Add Deal Button */}
        <button
          onClick={onAddDeal}
          className="w-full flex items-center justify-center gap-2 py-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors mt-2"
        >
          <Plus size={16} />
          <span className="text-sm font-medium">Add Deal</span>
        </button>
      </div>
    </div>
  )
}
