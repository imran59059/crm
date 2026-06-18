"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { DealColumn } from "./deal-column"
import { DealDetails } from "./deal-details"
import { Plus, Shield, X, Loader2 } from "lucide-react"
import { useDeals, useCreateDeal, useUpdateDealStage, useDeleteDeal, useUpdateDeal, useDealOwners } from "@/hooks/queries/use-deals"
import { usePipelines, useCreateStage } from "@/hooks/queries/use-pipelines"
import { useCustomers } from "@/hooks/queries/use-customers"
import { useLeads } from "@/hooks/queries/use-leads"
import { useStatuses } from "@/hooks/queries/use-statuses"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { Deal, Pipeline } from "@/lib/api/deals"
import { useAuthStore } from "@/lib/store/auth-store"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"
import { cn } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { useDrawerStore } from "@/hooks/use-drawer-store"
import { CreateDealForm } from "./deals/create-deal-form"
import { Button } from "@/components/ui/button"
export interface Stage {
  id: string
  title: string
  color: string
}

const stageColors = [
  "from-blue-500 to-blue-600",
  "from-amber-500 to-amber-600",
  "from-violet-500 to-violet-600",
  "from-emerald-500 to-emerald-600",
  "from-pink-500 to-pink-600",
  "from-purple-500 to-purple-600",
  "from-indigo-500 to-indigo-600",
  "from-cyan-500 to-cyan-600",
]

export function KanbanBoard() {
  const { user } = useAuthStore()
  const queryClient = useQueryClient()

  const [selectedOwners, setSelectedOwners] = useState<string[]>([])
  const [selectedPipeline, setSelectedPipeline] = useState<string | null>(null)

  const { data: pipelines = [], isLoading: isLoadingPipelines } = usePipelines()
  const { data: availableCustomers = [] } = useCustomers()
  const { data: statuses = [] } = useStatuses()

  const leadFilterStatus = useMemo(() => {
    const convertedValues = statuses
      .filter(s => s.category === 'CONVERTED')
      .map(s => s.value)
    const defaults = ['qualified', 'won', 'converted']
    const uniqueStatuses = Array.from(new Set([...defaults, ...convertedValues]))
    return uniqueStatuses.join(',')
  }, [statuses])

  const { data: leadsResponse } = useLeads({
    status: leadFilterStatus
  })
  const availableLeads = leadsResponse?.data || []
  const { data: availableUsers = [] } = useDealOwners()
  
  const isAdmin = user?.role === 'Admin' || user?.is_super_admin
  const { hasPermission } = useAuthStore.getState()
  const canViewAll = isAdmin || hasPermission('view_all_deals') || hasPermission('view_others_deals')

  // Set default pipeline if none selected
  useEffect(() => {
    if (!selectedPipeline && pipelines.length > 0) {
      const defaultPipeline = pipelines.find(p => p.is_default) || pipelines[0]
      setSelectedPipeline(defaultPipeline.id)
    }
  }, [pipelines, selectedPipeline])

  // Set default user filter
  useEffect(() => {
    if (user && selectedOwners.length === 0) {
      setSelectedOwners([String(user.id)])
    }
  }, [user])

  const { data: deals = {}, isLoading: isLoadingDeals } = useDeals(
    selectedPipeline || undefined,
    selectedOwners.length > 0 ? selectedOwners.join(',') : 'all'
  )

  const createDealMutation = useCreateDeal()
  const updateDealStageMutation = useUpdateDealStage()
  const deleteDealMutation = useDeleteDeal()
  const updateDealMutation = useUpdateDeal()
  const createStageMutation = useCreateStage()

  const { openDrawer, closeDrawer } = useDrawerStore()
  const [draggedDeal, setDraggedDeal] = useState<{ deal: Deal; fromStage: string } | null>(null)
  const [selectedStageForDeal, setSelectedStageForDeal] = useState("")

  const [showAddStageModal, setShowAddStageModal] = useState(false)
  const [newStageName, setNewStageName] = useState("")
  const [newStageCategory, setNewStageCategory] = useState("Open")

  const currentPipeline = pipelines.find(p => p.id === selectedPipeline)
  const stages: Stage[] = currentPipeline?.stages.map((stage, index) => ({
    id: stage.id,
    title: stage.name,
    color: stageColors[index % stageColors.length],
  })) || []

  const isLoading = isLoadingPipelines || isLoadingDeals
  const showSkeleton = useDelayedLoading(isLoading)

  const handleAddStage = async () => {
    if (!newStageName.trim() || !selectedPipeline) {
      toast.error("Please enter a stage name")
      return
    }

    createStageMutation.mutate({
      pipelineId: selectedPipeline,
      data: {
        name: newStageName,
        position: stages.length,
        stage_category: newStageCategory
      }
    }, {
      onSuccess: () => {
        setShowAddStageModal(false)
        setNewStageName("")
        setNewStageCategory("Open")
      }
    })
  }

  const handlePipelineChange = (pipelineId: string) => {
    setSelectedPipeline(pipelineId)
  }

  const handleDragStart = (deal: Deal, stage: string) => {
    setDraggedDeal({ deal, fromStage: stage })
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = async (toStage: string) => {
    if (!draggedDeal) return

    const { deal, fromStage } = draggedDeal

    // Permission checks
    const isAdmin = user?.role === 'Admin' || user?.is_super_admin
    const { hasPermission } = useAuthStore.getState()
    const canMoveAll = hasPermission('manage_all_deals') || hasPermission('edit_all_deals')
    const canMoveOwn = hasPermission('move_own_deals') || hasPermission('edit_deal')
    const currentUserId = user ? String(user.id) : null
    const isOwner = String(deal.owner_id) === currentUserId

    if (!isAdmin && !canMoveAll && !(canMoveOwn && isOwner)) {
      toast.error('You do not have permission to move this deal')
      setDraggedDeal(null)
      return
    }

    if (fromStage === toStage) {
      setDraggedDeal(null)
      return
    }

    updateDealStageMutation.mutate({ id: deal.id, stageId: toStage }, {
      onSuccess: () => {
        toast.success('Deal moved successfully')
      }
    })
    setDraggedDeal(null)
  }

  const handleAssign = async (dealId: string, userId: string) => {
    updateDealMutation.mutate({ id: dealId, data: { owner_id: userId } }, {
      onSuccess: () => {
        toast.success('Deal reassigned successfully')
      }
    })
  }

  const handleDeleteDeal = async (deal: Deal) => {
    if (!window.confirm(`Are you sure you want to delete "${deal.title}"?`)) return
    deleteDealMutation.mutate(deal.id)
  }

  const handleShowDetails = (deal: Deal, index: number) => {
    const allDeals = Object.values(deals).flat()
    openDrawer({
      title: "Deal Details",
      description: "View and manage deal information",
      size: "full",
      content: (
        <DealDetails
          deal={deal}
          dealIndex={index}
          totalDeals={allDeals.length}
          allDeals={allDeals}
          onClose={closeDrawer}
          isEmbedded={true}
          onNavigatePrevious={() => {
            const newIndex = Math.max(0, index - 1)
            handleShowDetails(allDeals[newIndex], newIndex)
          }}
          onNavigateNext={() => {
            const newIndex = Math.min(allDeals.length - 1, index + 1)
            handleShowDetails(allDeals[newIndex], newIndex)
          }}
        />
      )
    })
  }

  const handleOpenAddDeal = (stageId: string) => {
    setSelectedStageForDeal(stageId)
    openDrawer({
      title: "Add New Deal",
      description: "Create a new deal in the current stage",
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
            form="create-deal-form"
            type="submit"
            disabled={createDealMutation.isPending}
            className="flex-1 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-6 shadow-lg shadow-primary/20"
          >
            {createDealMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Create Deal
              </>
            )}
          </Button>
        </div>
      ),
      content: (
        <CreateDealForm
          availableLeads={availableLeads}
          isPending={createDealMutation.isPending}
          onSubmit={(data) => {
            createDealMutation.mutate({
              title: data.title,
              lead_id: data.lead_id || undefined,
              amount: Number.parseFloat(data.amount) || 0,
              pipeline_id: selectedPipeline!,
              stage_id: stageId,
              expected_close_date: data.dueDate || undefined,
              priority: data.priority,
            }, {
              onSuccess: () => {
                closeDrawer()
                setSelectedStageForDeal("")
              }
            })
          }}
        />
      )
    })
  }

  const handleAddDeal = async () => {
    // Legacy - keeping for compat if needed elsewhere
  }

  const getTotalValue = () => {
    return Object.values(deals).reduce((total, stageDeals) => {
      return total + (Array.isArray(stageDeals) ? stageDeals.reduce((sum, deal) => sum + (Number(deal.amount) || 0), 0) : 0)
    }, 0)
  }

  const getStageValue = (stageId: string) => {
    const stageDeals = deals[stageId] || []
    return stageDeals.reduce((sum, deal) => sum + (Number(deal.amount) || 0), 0)
  }

  const allDeals = Object.values(deals).flat()

  if (showSkeleton) {
    return <SkeletonLoader type="kanban" className="mt-20" />
  }

  if (isLoading) return null

  // Empty state when no pipelines exist
  if (pipelines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-muted/30 p-8">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">No Pipeline Found</h2>
          <p className="text-muted-foreground mb-6">
            You need to create a pipeline first to start managing your deals. A pipeline helps you organize and track your sales process.
          </p>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Go to <span className="font-semibold text-primary">Pipelines</span> menu to create your first pipeline and stages.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Stats Bar with Pipeline Selector and User Filter */}
      <div className="px-6 py-4 border-b border-border bg-card">
        <div className="flex items-center justify-between gap-4">
          {/* Left: Total Value */}
          <div className="flex-shrink-0">
            <p className="text-sm text-muted-foreground">Total Pipeline Value</p>
            <p className="text-3xl font-bold text-foreground">${(getTotalValue() / 1000).toFixed(0)}K</p>
          </div>
          {/* User Filter (Jira style) */}
          {canViewAll && (
            <div className="flex items-center gap-2 flex-1 max-w-xl">
              <div className="flex -space-x-2 items-center p-2">
                {(() => {
                  // Sort users: selected ones first
                  const sortedUsers = [...availableUsers].sort((a, b) => {
                    const aSelected = selectedOwners.includes(String(a.id))
                    const bSelected = selectedOwners.includes(String(b.id))
                    if (aSelected && !bSelected) return -1
                    if (!aSelected && bSelected) return 1
                    return 0
                  })

                  const displayedUsers = sortedUsers.slice(0, 5)
                  const overflowCount = sortedUsers.length - 5

                  return (
                    <>
                      {displayedUsers.map((u) => {
                        const userIdStr = String(u.id)
                        const isSelected = selectedOwners.includes(userIdStr)
                        const isMe = userIdStr === (user ? String(user.id) : null)
                        const initials = `${u.first_name?.[0] || ""}${u.last_name?.[0] || ""}`.toUpperCase() || u.email[0].toUpperCase()

                        return (
                          <button
                            type="button"
                            key={u.id}
                            onClick={() => {
                              setSelectedOwners(prev =>
                                prev.includes(userIdStr)
                                  ? prev.filter(id => id !== userIdStr)
                                  : [...prev, userIdStr]
                              )
                            }}
                            className={cn(
                              "relative inline-block transition-all focus:outline-none z-10 hover:z-20",
                              isSelected ? "scale-110 z-30 ring-2 ring-primary rounded-full shadow-lg" : "opacity-60 grayscale hover:opacity-100 hover:grayscale-0 shadow-sm"
                            )}
                            title={`${u.first_name} ${u.last_name}${isMe ? " (You)" : ""}`}
                          >
                            <Avatar className={cn(
                              "h-10 w-10 border-2 border-background shadow-sm transition-all duration-200",
                              isMe && "ring-1 ring-primary/40"
                            )}>
                              {u.avatar ? <AvatarImage src={u.avatar} /> : null}
                              <AvatarFallback className={cn(
                                "text-xs font-bold text-white",
                                isMe ? "bg-primary" : "bg-muted-foreground"
                              )}>
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            {isMe && (
                              <div className="absolute -top-1 -right-1 bg-primary rounded-full p-0.5 border border-background shadow-sm z-40">
                                <Shield size={10} className="text-primary-foreground" />
                              </div>
                            )}
                          </button>
                        )
                      })}

                      {overflowCount > 0 && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button type="button" className="z-10 h-10 w-10 rounded-full bg-muted border-2 border-primary-foreground flex items-center justify-center text-xs font-bold text-muted-foreground hover:bg-accent transition-colors">
                              +{overflowCount}
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-56 max-h-[400px] overflow-y-auto">
                            <DropdownMenuLabel>All Team Members</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {sortedUsers.map((u) => {
                              const userIdStr = String(u.id)
                              const isSelected = selectedOwners.includes(userIdStr)
                              const initials = `${u.first_name?.[0] || ""}${u.last_name?.[0] || ""}`.toUpperCase() || u.email[0].toUpperCase()

                              return (
                                <DropdownMenuCheckboxItem
                                  key={u.id}
                                  checked={isSelected}
                                  onCheckedChange={() => {
                                    setSelectedOwners(prev =>
                                      prev.includes(userIdStr)
                                        ? prev.filter(id => id !== userIdStr)
                                        : [...prev, userIdStr]
                                    )
                                  }}
                                  className="flex items-center gap-2"
                                >
                                  <Avatar className="h-6 w-6">
                                    {u.avatar ? <AvatarImage src={u.avatar} /> : null}
                                    <AvatarFallback className="text-[10px] bg-muted-foreground text-white">
                                      {initials}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-sm truncate">{u.first_name} {u.last_name}</span>
                                </DropdownMenuCheckboxItem>
                              )
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </>
                  )
                })()}

                <div className="flex items-center gap-2 ml-4 border-l border-border pl-4">
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = availableUsers.map(u => String(u.id))
                      setSelectedOwners(allIds)
                    }}
                    className="group flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-primary hover:bg-primary/10 rounded-lg transition-all active:scale-95 whitespace-nowrap"
                  >
                    <Plus size={14} className="group-hover:rotate-90 transition-transform" />
                    Select all
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedOwners([])}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-lg transition-all active:scale-95 whitespace-nowrap"
                  >
                    <X size={14} />
                    Clear all
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Right: Pipeline Selector */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-muted-foreground">Pipeline:</label>
            <select
              value={selectedPipeline || ""}
              onChange={(e) => handlePipelineChange(e.target.value)}
              className="px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 min-w-[200px] text-sm"
            >
              {pipelines.map((pipeline) => (
                <option key={pipeline.id} value={pipeline.id}>
                  {pipeline.name} {pipeline.is_default ? "★" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stage Stats */}
        <div className="flex gap-8 mt-4 overflow-x-auto pb-2">
          {stages.map((stage) => (
            <div key={stage.id} className="flex flex-col">
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-full bg-gradient-to-r", stage.color)} />
                <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">{stage.title}</p>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-xl font-bold text-foreground">{deals[stage.id]?.length || 0}</p>
                <p className="text-[10px] text-muted-foreground font-medium">${(getStageValue(stage.id) / 1000).toFixed(1)}k</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto p-6 bg-background">
        <div className="flex gap-4 h-full min-w-max">
          {stages.map((stage) => (
            <DealColumn
              key={stage.id}
              stageId={stage.id}
              title={stage.title}
              color={stage.color}
              deals={deals[stage.id] || []}
              availableUsers={availableUsers}
              availableCustomers={availableCustomers}
              availableLeads={availableLeads}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onAssign={handleAssign}
              onEditDeal={(deal) => {
                const allDeals = Object.values(deals).flat()
                const index = allDeals.findIndex(d => d.id === deal.id)
                handleShowDetails(deal, index)
              }}
              onDeleteDeal={handleDeleteDeal}
              onDealClick={(deal) => {
                const allDeals = Object.values(deals).flat()
                const index = allDeals.findIndex(d => d.id === deal.id)
                handleShowDetails(deal, index)
              }}
              onAddDeal={() => handleOpenAddDeal(stage.id)}
              stageValue={getStageValue(stage.id)}
              onEditStage={() => { }}
              isEditingStage={false}
              editingStageName=""
              onSaveEditStage={() => { }}
              onCancelEditStage={() => { }}
              onEditingStageName={() => { }}
            />
          ))}

          {/* Add New Stage Placeholder */}
          {(user?.is_super_admin || user?.permissions?.includes('create_stage')) && (
            <div className="w-80 flex-shrink-0 mt-10">
              <button
                onClick={() => setShowAddStageModal(true)}
                className="w-full h-[500px] border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-3 text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-muted/30 transition-all group"
              >
                <div className="p-4 rounded-full bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-all duration-300">
                  <Plus size={32} />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-base">Add New Stage</p>
                  <p className="text-xs text-muted-foreground mt-1 px-4">Create a new column in your pipeline</p>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={false}>
        {/* Placeholder for legacy modal removal */}
      </AlertDialog>
      {/* Add Stage Modal */}
      {showAddStageModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-xl border border-border shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-border bg-muted/30">
              <h2 className="text-xl font-bold text-foreground">Add New Stage</h2>
              <p className="text-sm text-muted-foreground mt-1">Add a new step to your sales process</p>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="text-sm font-semibold text-foreground mb-1.5 block">Stage Name *</label>
                <input
                  type="text"
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="e.g. Negotiation"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-foreground mb-1.5 block">Category</label>
                <select
                  value={newStageCategory}
                  onChange={(e) => setNewStageCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                >
                  <option value="Open">Open (Active Deal)</option>
                  <option value="Closed Won">Won (Successful Deal)</option>
                  <option value="Closed Lost">Lost (Unsuccessful Deal)</option>
                </select>
                <p className="text-[10px] text-muted-foreground mt-1.5 px-1">
                  Catagories help in tracking conversion rates and final deal status.
                </p>
              </div>
            </div>

            <div className="p-6 bg-muted/30 border-t border-border flex gap-3">
              <button
                onClick={() => {
                  setShowAddStageModal(false)
                  setNewStageName("")
                }}
                className="flex-1 px-4 py-2.5 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={handleAddStage}
                disabled={createStageMutation.isPending}
                className="flex-1 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-all font-semibold text-sm shadow-md active:scale-95 flex items-center justify-center gap-2"
              >
                {createStageMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Add Stage
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
