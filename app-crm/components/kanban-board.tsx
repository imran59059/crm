"use client"

import { useState, useEffect } from "react"
import { DealColumn } from "./deal-column"
import { DealDetails } from "./deal-details"
import { Plus } from "lucide-react"
import { dealsApi, pipelinesApi, type Deal, type Pipeline, type PipelineStage } from "@/lib/api/deals"
import { companiesApi } from "@/lib/api/companies"
import type { Company } from "@/lib/types/companies"
import { toast } from "sonner"
import { useAuthStore } from "@/lib/store/auth-store"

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

  const [draggedDeal, setDraggedDeal] = useState<{ deal: Deal; fromStage: string } | null>(null)
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null)
  const [selectedDealIndex, setSelectedDealIndex] = useState(0)
  const [showAddDealModal, setShowAddDealModal] = useState(false)
  const [selectedStageForDeal, setSelectedStageForDeal] = useState("")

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
  }, [])

  // Set default owner name when user is loaded
  useEffect(() => {
    if (user && !newDealForm.owner) {
      setNewDealForm(prev => ({
        ...prev,
        owner: `${user.first_name} ${user.last_name}`
      }))
    }
  }, [user])

  useEffect(() => {
    if (selectedPipeline) {
      loadDeals()
    }
  }, [selectedPipeline])

  const loadPipelines = async () => {
    try {
      const response = await pipelinesApi.getAll()
      if (response.success && response.data.length > 0) {
        setPipelines(response.data)
        const defaultPipeline = response.data.find(p => p.is_default) || response.data[0]
        setSelectedPipeline(defaultPipeline.id)

        // Convert pipeline stages to UI stages
        const uiStages: Stage[] = defaultPipeline.stages.map((stage, index) => ({
          id: stage.id,
          title: stage.name,
          color: stageColors[index % stageColors.length],
        }))
        setStages(uiStages)
      } else {
        setPipelines([])
        setStages([])
        setSelectedPipeline(null)
      }
    } catch (error) {
      console.error('Failed to load pipelines:', error)
      toast.error('Failed to load pipelines')
      setPipelines([])
      setStages([])
      setSelectedPipeline(null)
    } finally {
      setIsLoading(false)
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

  const loadDeals = async () => {
    setIsLoading(true)
    try {
      if (!selectedPipeline) {
        setDeals({})
        return
      }
      const response = await dealsApi.getAll(selectedPipeline)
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

    if (fromStage === toStage) {
      setDraggedDeal(null)
      return
    }

    // Optimistic update
    setDeals((prevDeals) => {
      const newDeals = { ...prevDeals }
      newDeals[fromStage] = newDeals[fromStage].filter((d) => d.id !== deal.id)
      newDeals[toStage] = [...(newDeals[toStage] || []), deal]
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
          [selectedStageForDeal]: [...(prevDeals[selectedStageForDeal] || []), newDeal],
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
      {/* Stats Bar with Pipeline Selector */}
      <div className="px-6 py-4 border-b border-border bg-card">
        <div className="flex items-center justify-between">
          {/* Left: Total Value */}
          <div>
            <p className="text-sm text-muted-foreground">Total Pipeline Value</p>
            <p className="text-3xl font-bold text-foreground">${(getTotalValue() / 1000).toFixed(0)}K</p>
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
          {/* Center: Stage Stats */}
          <div className="flex gap-6">
            {stages.map((stage) => (
              <div key={stage.id} className="text-center">
                <p className="text-2xl font-bold text-foreground">{deals[stage.id]?.length || 0}</p>
                <p className="text-xs text-muted-foreground">{stage.title}</p>
              </div>
            ))}
          </div>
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
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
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
    </div>
  )
}
