"use client"

import type { Deal } from "./kanban-board"
import { cn } from "@/lib/utils"
import { GripVertical, ChevronRight } from "lucide-react"

interface DealCardProps {
  deal: Deal
  stageId: string
  onDragStart: (deal: Deal, stage: string) => void
  onDealClick: (deal: Deal) => void
}

export function DealCard({ deal, stageId, onDragStart, onDealClick }: DealCardProps) {
  const getPriorityColor = (priority: string) => {
    const colors = {
      high: "bg-red-100 text-red-700",
      medium: "bg-amber-100 text-amber-700",
      low: "bg-green-100 text-green-700",
    }
    return colors[priority as keyof typeof colors] || colors.low
  }

  return (
    <div
      draggable
      onDragStart={() => onDragStart(deal, stageId)}
      className="group bg-card border border-border rounded-lg p-4 cursor-grab active:cursor-grabbing hover:shadow-md hover:border-primary/50 transition-all"
    >
      {/* Header with drag handle */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1">
          <h4 className="font-medium text-foreground text-sm group-hover:text-primary transition-colors line-clamp-2">
            {deal.title}
          </h4>
          <p className="text-xs text-muted-foreground mt-1">{deal.company}</p>
        </div>
        <GripVertical
          size={16}
          className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
        />
      </div>

      {/* Amount */}
      <div className="mb-3 pb-3 border-b border-border">
        <p className="text-lg font-bold text-primary">${(deal.amount / 1000).toFixed(0)}K</p>
      </div>

      {/* Meta Info */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center text-xs font-bold text-white">
              {deal.avatar}
            </div>
            <span className="text-xs text-muted-foreground">{deal.owner}</span>
          </div>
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
