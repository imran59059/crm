"use client"

import { useState, useEffect, useRef } from "react"
import { DealColumn } from "./deal-column"
import { DealDetails } from "./deal-details"
import { Plus, Shield, X } from "lucide-react"
import { dealsApi, pipelinesApi, type Deal, type Pipeline, type PipelineStage } from "@/lib/api/deals"
import { companiesApi } from "@/lib/api/companies"
import { usersApi } from "@/lib/api/users"
import type { Company } from "@/lib/types/companies"
import type { User } from "@/lib/types/users"
import { toast } from "sonner"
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
import { cn } from "@/lib/utils"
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
  const [deals, setDeals] = useState<Record<string, Deal[]>>({})
  const [stages, setStages] = useState<Stage[]>([])
  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [selectedPipeline, setSelectedPipeline] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [availableCompanies, setAvailableCompanies] = useState<Company[]>([])
  const [availableUsers, setAvailableUsers] = useState<User[]>([])
  const [selectedOwners, setSelectedOwners] = useState<string[]>([])

  const [draggedDeal, setDraggedDeal] = useState<{ deal: Deal; fromStage: string } | null>(null)
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null)
  const [selectedDealIndex, setSelectedDealIndex] = useState(0)
  const [showAddDealModal, setShowAddDealModal] = useState(false)
  const [selectedStageForDeal, setSelectedStageForDeal] = useState("")

  const lastPipelineRef = useRef<string | null>(null)

  const [showAddStageModal, setShowAddStageModal] = useState(false)
  const [newStageName, setNewStageName] = useState("")
  const [newStageCategory, setNewStageCategory] = useState("Open")

  const [newDealForm, setNewDealForm] = useState<{
    title: string
    company_id: string
    amount: string
    owner: string
    dueDate: string
    priority: "high" | "medium" | "low"
  }>({
    title: "",
    company_id: "",
    amount: "",
    owner: "",
    dueDate: "",
    priority: "medium",
  })

  const { user } = useAuthStore()

  // Load pipelines and deals on mount
  useEffect(() => {
    loadPipelines()
    loadCompanies()
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const response = await dealsApi.getOwners()
      if (response.success) {
        setAvailableUsers(response.data)
      }
    } catch (error) {
      console.error('Failed to load owners:', error)
    }
  }

  // Set default owner name when user is loaded
  useEffect(() => {
    if (user && !newDealForm.owner) {
      setNewDealForm(prev => ({
        ...prev,
        owner: `${user.first_name} ${user.last_name}`
      }))

      // Default filter to current user
      if (selectedOwners.length === 0) {
        setSelectedOwners([String(user.id)])
      }
    }
  }, [user])

  useEffect(() => {
    if (selectedPipeline) {
      const isPipelineChange = selectedPipeline !== lastPipelineRef.current
      loadDeals(isPipelineChange)
      lastPipelineRef.current = selectedPipeline
    }
  }, [selectedPipeline, selectedOwners])

  const loadPipelines = async (selectedId?: string) => {
    setIsLoading(!selectedId)
    let willLoadDeals = false
    try {
      const response = await pipelinesApi.getAll()
      if (response.success && response.data.length > 0) {
        setPipelines(response.data)

        const currentId = selectedId || selectedPipeline || (response.data.find(p => p.is_default) || response.data[0]).id
        setSelectedPipeline(currentId)
        willLoadDeals = true

        const pipeline = response.data.find(p => p.id === currentId)
        if (pipeline) {
          const uiStages: Stage[] = pipeline.stages.map((stage, index) => ({
            id: stage.id,
            title: stage.name,
            color: stageColors[index % stageColors.length],
          }))
          setStages(uiStages)
        }
      } else {
        setPipelines([])
        setStages([])
      }
    } catch (error) {
      console.error('Failed to load pipelines:', error)
      toast.error('Failed to load pipelines')
      setPipelines([])
      setStages([])
      setSelectedPipeline(null)
    } finally {
      // Only turn off loading if we don't have a pipeline to load deals for
      // If we have one, loadDeals will handle turning off the loader
      if (!willLoadDeals) {
        setIsLoading(false)
      }
    }
  }

  const handleAddStage = async () => {
    if (!newStageName.trim() || !selectedPipeline) {
      toast.error("Please enter a stage name")
      return
    }

    try {
      const nextPosition = stages.length
      const response = await pipelinesApi.createStage(selectedPipeline, {
        name: newStageName,
        position: nextPosition,
        stage_category: newStageCategory
      })

      if (response.success) {
        toast.success("Stage added successfully")
        setShowAddStageModal(false)
        setNewStageName("")
        setNewStageCategory("Open")
        loadPipelines(selectedPipeline)
      }
    } catch (error) {
      console.error("Failed to add stage:", error)
      toast.error("Failed to add stage")
    }
  }

  const loadCompanies = async () => {
    try {
      const response = await companiesApi.getAll()
      if (response.success) {
        setAvailableCompanies(response.data)
      }
    } catch (error) {
      console.error('Failed to load companies:', error)
    }
  }

  const handlePipelineChange = (pipelineId: string) => {
    setSelectedPipeline(pipelineId)
    const pipeline = pipelines.find(p => p.id === pipelineId)
    if (pipeline) {
      const uiStages: Stage[] = pipeline.stages.map((stage, index) => ({
        id: stage.id,
        title: stage.name,
        color: stageColors[index % stageColors.length],
      }))
      setStages(uiStages)
    }
  }

  const loadDeals = async (showLoading = false) => {
    if (showLoading) setIsLoading(true)
    try {
      if (!selectedPipeline) {
        setDeals({})
        return
      }

      // If owners are selected, pass them as comma-separated string
      // If no owners selected (all unticked), pass 'all' or empty to show according to user role
      // But based on user request, by default show own deals.
      const ownerIdsParam = selectedOwners.length > 0 ? selectedOwners.join(',') : 'all'

      const response = await dealsApi.getAll(selectedPipeline, ownerIdsParam)
      if (response.success) {
        setDeals(response.data)
      }
    } catch (error) {
      console.error('Failed to load deals:', error)
      toast.error('Failed to load deals')
      setDeals({})
    } finally {
      setIsLoading(false)
    }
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
    const { hasPermission } = useAuthStore.getState()

    // Ownership check for drag and drop
    const isAdmin = user?.role === 'Admin' || user?.is_super_admin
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

    // Optimistic update
    setDeals((prevDeals) => {
      const newDeals = { ...prevDeals }
      newDeals[fromStage] = newDeals[fromStage].filter((d) => d.id !== deal.id)
      newDeals[toStage] = [deal, ...(newDeals[toStage] || [])]
      return newDeals
    })

    setDraggedDeal(null)

    // Show instant feedback
    toast.success('Deal moved successfully')

    // Update on backend
    try {
      await dealsApi.updateStage(deal.id, toStage)
    } catch (error) {
      console.error('Failed to update deal stage:', error)
      toast.error('Failed to move deal')
      // Revert on error
      loadDeals()
    }
  }

  const handleAssign = async (dealId: string, userId: string) => {
    try {
      const response = await dealsApi.update(dealId, { owner_id: userId })
      if (response.success) {
        toast.success('Deal reassigned successfully')
        loadDeals() // Refresh board to show new owner
      } else {
        toast.error('Failed to reassign deal')
      }
    } catch (error) {
      console.error('Failed to reassign deal:', error)
      toast.error('Failed to reassign deal')
    }
  }

  const handleDeleteDeal = async (deal: Deal) => {
    if (!window.confirm(`Are you sure you want to delete "${deal.title}"?`)) return

    try {
      const response = await dealsApi.delete(deal.id)
      if (response.success) {
        toast.success("Deal deleted successfully")
        loadDeals() // Refresh the board
      } else {
        toast.error(response.message || "Failed to delete deal")
      }
    } catch (error) {
      toast.error("Failed to delete deal")
      console.error(error)
    }
  }

  const handleAddDeal = async () => {
    if (!newDealForm.title || !selectedStageForDeal || !selectedPipeline) {
      toast.error("Please fill in required fields")
      return
    }

    setIsSubmitting(true)

    try {
      // Create deal via API
      const response = await dealsApi.create({
        title: newDealForm.title,
        company_id: newDealForm.company_id || undefined,
        contact_id: undefined, // TODO: Add contact selection
        amount: Number.parseFloat(newDealForm.amount) || 0,
        pipeline_id: selectedPipeline,
        stage_id: selectedStageForDeal,
        expected_close_date: newDealForm.dueDate || undefined,
      })

      if (response.success && response.data) {
        // Add to local state
        const newDeal: Deal = {
          id: response.data.id,
          title: response.data.title,
          company: availableCompanies.find(c => c.id === newDealForm.company_id)?.name || "No company",
          amount: response.data.amount,
          owner: newDealForm.owner || "Unassigned",
          owner_id: user ? String(user.id) : "",
          avatar: newDealForm.owner
            ? newDealForm.owner
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
            : "??",
          dueDate: newDealForm.dueDate || "No date",
          priority: newDealForm.priority,
          status: response.data.status || "open",
        }

        setDeals((prevDeals) => ({
          ...prevDeals,
          [selectedStageForDeal]: [newDeal, ...(prevDeals[selectedStageForDeal] || [])],
        }))

        toast.success("Deal created successfully")

        // Reset form
        setNewDealForm({
          title: "",
          company_id: "",
          amount: "",
          owner: user ? `${user.first_name} ${user.last_name}` : "",
          dueDate: "",
          priority: "medium",
        })
        setShowAddDealModal(false)
        setSelectedStageForDeal("")
      }
    } catch (error: any) {
      console.error("Failed to create deal:", error)
      toast.error(error?.message || "Failed to create deal")
    } finally {
      setIsSubmitting(false)
    }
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

  // Empty state when no pipelines exist
  if (!isLoading && pipelines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 p-8">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Pipeline Found</h2>
          <p className="text-gray-600 mb-6">
            You need to create a pipeline first to start managing your deals. A pipeline helps you organize and track your sales process.
          </p>
          <div className="space-y-3">
            <p className="text-sm text-gray-500">
              Go to <span className="font-semibold text-blue-600">Pipelines</span> menu to create your first pipeline and stages.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading deals...</p>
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
                            isSelected ? "scale-110 z-30 ring-2 ring-blue-500 rounded-full" : "opacity-60 grayscale hover:opacity-100 hover:grayscale-0"
                          )}
                          title={`${u.first_name} ${u.last_name}${isMe ? " (You)" : ""}`}
                        >
                          <Avatar className={cn(
                            "h-10 w-10 border-2 border-primary-foreground shadow-sm transition-transform duration-200",
                            isMe && "ring-1 ring-blue-400"
                          )}>
                            {u.avatar ? <AvatarImage src={u.avatar} /> : null}
                            <AvatarFallback className={cn(
                              "text-xs font-bold text-white",
                              isMe ? "bg-blue-600" : "bg-muted-foreground"
                            )}>
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          {isMe && (
                            <div className="absolute -top-1 -right-1 bg-blue-500 rounded-full p-0.5 border border-primary-foreground shadow-sm z-40">
                              <Shield size={10} className="text-white" />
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
                  className="group flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600 hover:bg-blue-50 rounded-lg transition-all active:scale-95 whitespace-nowrap"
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

          {/* Right: Pipeline Selector */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-muted-foreground">Pipeline:</label>
            <select
              value={selectedPipeline || ""}
              onChange={(e) => handlePipelineChange(e.target.value)}
              className="px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[200px] text-sm"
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
              availableCompanies={availableCompanies}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onAssign={handleAssign}
              onEditDeal={(deal) => {
                setSelectedDeal(deal)
                const allDeals = Object.values(deals).flat()
                setSelectedDealIndex(allDeals.findIndex(d => d.id === deal.id))
              }}
              onDeleteDeal={handleDeleteDeal}
              onUpdateDeal={loadDeals}
              onDealClick={(deal) => {
                setSelectedDeal(deal)
                const allDeals = Object.values(deals).flat()
                setSelectedDealIndex(allDeals.findIndex(d => d.id === deal.id))
              }}
              onAddDeal={() => {
                setSelectedStageForDeal(stage.id)
                setShowAddDealModal(true)
              }}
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

      {/* Deal Details Sidebar */}
      {selectedDeal && (
        <DealDetails
          deal={selectedDeal}
          dealIndex={selectedDealIndex}
          totalDeals={allDeals.length}
          allDeals={allDeals}
          onClose={() => setSelectedDeal(null)}
          onNavigatePrevious={() => {
            const newIndex = Math.max(0, selectedDealIndex - 1)
            setSelectedDealIndex(newIndex)
            setSelectedDeal(allDeals[newIndex])
          }}
          onNavigateNext={() => {
            const newIndex = Math.min(allDeals.length - 1, selectedDealIndex + 1)
            setSelectedDealIndex(newIndex)
            setSelectedDeal(allDeals[newIndex])
          }}
        />
      )}

      {/* Add Deal Modal */}
      {showAddDealModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card rounded-lg border border-border p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-foreground">Add New Deal</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Deal Title *</label>
                <input
                  type="text"
                  value={newDealForm.title}
                  onChange={(e) => setNewDealForm({ ...newDealForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter deal title"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Company</label>
                <select
                  value={newDealForm.company_id}
                  onChange={(e) => setNewDealForm({ ...newDealForm, company_id: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a company</option>
                  {availableCompanies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Amount</label>
                <input
                  type="number"
                  value={newDealForm.amount}
                  onChange={(e) => setNewDealForm({ ...newDealForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Deal value"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Due Date</label>
                <input
                  type="date"
                  value={newDealForm.dueDate}
                  onChange={(e) => setNewDealForm({ ...newDealForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Priority</label>
                <select
                  value={newDealForm.priority}
                  onChange={(e) => setNewDealForm({ ...newDealForm, priority: e.target.value as "high" | "medium" | "low" })}
                  className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowAddDealModal(false)
                  setSelectedStageForDeal("")
                }}
                className="flex-1 px-4 py-2 border border-border rounded-lg text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddDeal}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Add Deal
              </button>
            </div>
          </div>
        </div>
      )}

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
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  placeholder="e.g. Negotiation"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-foreground mb-1.5 block">Category</label>
                <select
                  value={newStageCategory}
                  onChange={(e) => setNewStageCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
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
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all font-semibold text-sm shadow-md active:scale-95"
              >
                Add Stage
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
