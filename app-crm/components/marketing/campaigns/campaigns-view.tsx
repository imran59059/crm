"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Megaphone,
  Plus,
  Search,
  MoreHorizontal,
  ArrowLeft,
  Users,
  Target,
  TrendingUp,
  Calendar,
  Mail,
  Eye,
  MousePointerClick,
  ChevronDown,
  Pencil,
  Copy,
  Trash2,
  Pause,
  Play,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { marketingApi } from "@/lib/api/marketing"
import { leadsApi } from "@/lib/api/leads"
import { contactsApi, contactListsApi } from "@/lib/api/contacts"
import { Campaign, CampaignType, CampaignStatus } from "@/lib/types/marketing"
import { useLoadingStore } from "@/lib/store/use-loading-store"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"

// --- Helpers ---

function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return n.toLocaleString()
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

const statusColor: Record<string, string> = {
  Active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Paused: "bg-amber-50 text-amber-700 border-amber-200",
  Draft: "bg-slate-100 text-slate-600 border-slate-200",
  Completed: "bg-blue-50 text-blue-700 border-blue-200",
}

const typeColor: Record<string, string> = {
  Email: "bg-indigo-50 text-indigo-700",
  Social: "bg-sky-50 text-sky-700",
  Webinar: "bg-purple-50 text-purple-700",
  Content: "bg-teal-50 text-teal-700",
  Event: "bg-rose-50 text-rose-700",
  PPC: "bg-orange-50 text-orange-700",
}

// ========================================
// MAIN COMPONENT
// ========================================

export function CampaignsView() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const { startLoading, stopLoading } = useLoadingStore()
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false)
  const showSkeleton = useDelayedLoading(isLoadingCampaigns)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("All")
  const [showCreate, setShowCreate] = useState(false)
  const [newCampaign, setNewCampaign] = useState({
    name: "",
    description: "",
    type: "Email" as CampaignType,
    budget: "",
    startDate: "",
    endDate: "",
    owner: "Sarah Johnson",
  })
  const [showEdit, setShowEdit] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null)
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    type: "Email" as CampaignType,
    budget: "",
    startDate: "",
    endDate: "",
    owner: "Sarah Johnson",
    status: "" as CampaignStatus | "Draft",
  })

  const fetchCampaigns = useCallback(async () => {
    try {
      if (campaigns.length === 0) setIsLoadingCampaigns(true)
      const response = await marketingApi.getCampaigns()
      if (response.success) {
        setCampaigns(response.data.map(c => {
          const raw = c as any
          return {
            ...c,
            status: c.status === 'planned' ? 'Draft' : c.status,
            reach: Number(raw.reach) || 0,
            leadsGenerated: Number(raw.leads_generated) || 0,
            conversion: Number(raw.conversion) || 0,
            budget: Number(raw.budget) || 0,
            spent: Number(raw.spent) || 0,
            startDate: raw.start_date || raw.startDate,
            endDate: raw.end_date || raw.endDate,
            owner: raw.owner || "Unassigned",
            performance: c.performance || {
              sent: 0, delivered: 0, opened: 0, clicked: 0, converted: 0,
              openRate: 0, clickRate: 0, conversionRate: 0, weeklyData: [],
            }
          }
        }))
      }
    } catch (error) {
      console.error("Failed to fetch campaigns:", error)
    } finally {
      setIsLoadingCampaigns(false)
    }
  }, [campaigns.length])

  useEffect(() => {
    fetchCampaigns()
  }, [fetchCampaigns])

  const filtered = campaigns.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === "All" || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalReach = campaigns.reduce((s, c) => s + c.reach, 0)
  const totalLeads = campaigns.reduce((s, c) => s + c.leadsGenerated, 0)
  const activeCampaigns = campaigns.filter((c) => c.status === "Active").length

  async function handleCreate() {
    if (!newCampaign.name.trim()) return
    try {
      startLoading("Creating campaign...")
      const response = await marketingApi.createCampaign({
        name: newCampaign.name,
        description: newCampaign.description,
        type: newCampaign.type,
        budget: Number(newCampaign.budget) || 0,
        start_date: newCampaign.startDate,
        end_date: newCampaign.endDate,
        owner: newCampaign.owner,
      })
      if (response.success) {
        fetchCampaigns()
        setNewCampaign({ name: "", description: "", type: "Email", budget: "", startDate: "", endDate: "", owner: "Sarah Johnson" })
        setShowCreate(false)
      }
    } catch (error) {
      console.error("Failed to create campaign:", error)
    } finally {
      stopLoading()
    }
  }

  async function handleUpdate() {
    if (!editingCampaign || !editForm.name.trim()) return
    try {
      startLoading("Updating campaign...")
      const response = await marketingApi.updateCampaign(editingCampaign.id, {
        name: editForm.name,
        description: editForm.description,
        type: editForm.type,
        budget: Number(editForm.budget) || 0,
        start_date: editForm.startDate,
        end_date: editForm.endDate,
        owner: editForm.owner,
        status: editForm.status === "Draft" ? "planned" : editForm.status as CampaignStatus,
      })
      if (response.success) {
        fetchCampaigns()
        if (selectedCampaign?.id === editingCampaign.id) {
          // Update selected campaign view if it's the one we're editing
          const updated = { ...selectedCampaign, ...response.data }
          setSelectedCampaign(updated as unknown as Campaign)
        }
        setShowEdit(false)
        setEditingCampaign(null)
      }
    } catch (error) {
      console.error("Failed to update campaign:", error)
    } finally {
      stopLoading()
    }
  }

  function openEdit(campaign: Campaign) {
    setEditingCampaign(campaign)
    setEditForm({
      name: campaign.name,
      description: campaign.description || "",
      type: campaign.type,
      budget: campaign.budget.toString(),
      startDate: campaign.startDate ? new Date(campaign.startDate).toISOString().split('T')[0] : "",
      endDate: campaign.endDate ? new Date(campaign.endDate).toISOString().split('T')[0] : "",
      owner: campaign.owner,
      status: campaign.status,
    })
    setShowEdit(true)
  }

  async function handleToggleStatus(campaign: Campaign) {
    const nextStatus = campaign.status === "Active" ? "Paused" : "Active"
    try {
      startLoading(`Updating status to ${nextStatus}...`)
      const response = await marketingApi.updateCampaign(campaign.id, { status: nextStatus })
      if (response.success) {
        setCampaigns(campaigns.map((c) => (c.id === campaign.id ? { ...c, status: nextStatus } : c)))
        if (selectedCampaign?.id === campaign.id) {
          setSelectedCampaign({ ...selectedCampaign, status: nextStatus })
        }
      }
    } catch (error) {
      console.error("Failed to toggle status:", error)
    } finally {
      stopLoading()
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this campaign?")) return
    try {
      startLoading("Deleting campaign...")
      const response = await marketingApi.deleteCampaign(id)
      if (response.success) {
        setCampaigns(campaigns.filter((c) => c.id !== id))
        if (selectedCampaign?.id === id) setSelectedCampaign(null)
      }
    } catch (error) {
      console.error("Failed to delete campaign:", error)
    } finally {
      stopLoading()
    }
  }

  async function handleDuplicate(campaign: Campaign) {
    try {
      startLoading("Duplicating campaign...")
      const response = await marketingApi.createCampaign({
        name: `${campaign.name} (Copy)`,
        description: campaign.description,
        type: campaign.type,
        budget: campaign.budget,
        start_date: new Date().toISOString().split('T')[0],
        owner: campaign.owner,
      })
      if (response.success) {
        fetchCampaigns()
      }
    } catch (error) {
      console.error("Failed to duplicate campaign:", error)
    } finally {
      stopLoading()
    }
  }

  // --- Render ---
  return (
    <>
      {selectedCampaign ? (
        <CampaignDetail
          campaign={selectedCampaign}
          onBack={() => setSelectedCampaign(null)}
          onToggleStatus={() => handleToggleStatus(selectedCampaign)}
          onEdit={() => openEdit(selectedCampaign)}
        />
      ) : (
        <div className="p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                <Megaphone size={24} className="text-primary" />
                Campaigns
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Create, manage, and track campaign performance across channels.
              </p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 rounded-lg bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90"
            >
              <Plus size={16} />
              Create Campaign
            </button>
          </div>

          <>
            {/* Summary Tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Reach</p>
                <p className="mt-1.5 text-2xl font-bold text-foreground">{formatNumber(totalReach)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Leads Generated</p>
                <p className="mt-1.5 text-2xl font-bold text-foreground">{formatNumber(totalLeads)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Active Campaigns</p>
                <p className="mt-1.5 text-2xl font-bold text-foreground">{activeCampaigns}</p>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search campaigns..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-border bg-card py-2.5 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {["All", "Active", "Paused", "Draft", "Completed"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={cn(
                      "rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors",
                      statusFilter === s
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Campaign Cards Grid */}
            {showSkeleton ? (
              <SkeletonLoader type="card" count={6} />
            ) : isLoadingCampaigns ? null : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map((campaign) => (
                  <div
                    key={campaign.id}
                    onClick={() => setSelectedCampaign(campaign)}
                    className="group cursor-pointer rounded-xl border border-border bg-card p-5 transition-all hover:border-foreground/20 hover:shadow-md"
                  >
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", typeColor[campaign.type])}>
                            {campaign.type}
                          </span>
                          <span className={cn("rounded-md border px-2 py-0.5 text-xs font-medium", statusColor[campaign.status as string])}>
                            {campaign.status}
                          </span>
                        </div>
                        <h3 className="mt-2.5 text-base font-semibold text-foreground truncate">{campaign.name}</h3>
                        <p className="mt-1 text-sm text-muted-foreground line-clamp-2 leading-relaxed">{campaign.description}</p>
                      </div>

                      {/* Actions */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-secondary"
                          >
                            <MoreHorizontal size={16} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          {(campaign.status === "Active" || campaign.status === "Paused") && (
                            <DropdownMenuItem
                              onClick={(e) => { e.stopPropagation(); handleToggleStatus(campaign) }}
                              className="cursor-pointer"
                            >
                              {campaign.status === "Active" ? <Pause size={14} className="mr-2" /> : <Play size={14} className="mr-2" />}
                              {campaign.status === "Active" ? "Pause" : "Resume"}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); openEdit(campaign) }}
                            className="cursor-pointer"
                          >
                            <Pencil size={14} className="mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); handleDuplicate(campaign) }}
                            className="cursor-pointer"
                          >
                            <Copy size={14} className="mr-2" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); handleDelete(campaign.id) }}
                            className="cursor-pointer text-destructive focus:text-destructive"
                          >
                            <Trash2 size={14} className="mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Stats */}
                    <div className="mt-4 flex items-center gap-4 border-t border-border pt-4">
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground">Reach</p>
                        <p className="text-sm font-semibold text-foreground">{formatNumber(campaign.reach)}</p>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground">Leads</p>
                        <p className="text-sm font-semibold text-foreground">{formatNumber(campaign.leadsGenerated)}</p>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground">Conversion</p>
                        <p className="text-sm font-semibold text-foreground">{campaign.conversion}%</p>
                      </div>
                    </div>

                    {/* Budget bar */}
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Budget</span>
                        <span>{formatCurrency(campaign.spent)} / {formatCurrency(campaign.budget)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-foreground/60 transition-all"
                          style={{ width: `${campaign.budget > 0 ? Math.min((campaign.spent / campaign.budget) * 100, 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(!isLoadingCampaigns && !showSkeleton && filtered.length === 0) && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Megaphone size={40} className="text-muted-foreground/40" />
                <p className="mt-3 text-sm font-medium text-muted-foreground">No campaigns found</p>
                <p className="mt-1 text-xs text-muted-foreground">Try adjusting your search or filters.</p>
              </div>
            )}
          </>
        </div>
      )}

      {/* Create Campaign Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
            <h2 className="text-lg font-bold text-foreground">Create Campaign</h2>
            <p className="text-sm text-muted-foreground mt-1">Set up a new campaign to reach your audience.</p>
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Campaign Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Q2 Product Launch"
                  value={newCampaign.name}
                  onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Description</label>
                <textarea
                  rows={3}
                  placeholder="Brief description of this campaign..."
                  value={newCampaign.description}
                  onChange={(e) => setNewCampaign({ ...newCampaign, description: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Type</label>
                  <select
                    value={newCampaign.type}
                    onChange={(e) => setNewCampaign({ ...newCampaign, type: e.target.value as CampaignType })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {["Email", "Social", "Webinar", "Content", "Event", "PPC"].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Budget</label>
                  <input
                    type="number"
                    placeholder="$0"
                    value={newCampaign.budget}
                    onChange={(e) => setNewCampaign({ ...newCampaign, budget: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Start Date</label>
                  <input
                    type="date"
                    value={newCampaign.startDate}
                    onChange={(e) => setNewCampaign({ ...newCampaign, startDate: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">End Date</label>
                  <input
                    type="date"
                    value={newCampaign.endDate}
                    onChange={(e) => setNewCampaign({ ...newCampaign, endDate: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Owner</label>
                <select
                  value={newCampaign.owner}
                  onChange={(e) => setNewCampaign({ ...newCampaign, owner: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {["Sarah Johnson", "Mike Chen", "Emily Davis"].map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-border bg-transparent px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!newCampaign.name.trim()}
                className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90 disabled:opacity-50"
              >
                Create Campaign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Campaign Modal */}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
            <h2 className="text-lg font-bold text-foreground">Edit Campaign</h2>
            <p className="text-sm text-muted-foreground mt-1">Update your campaign details.</p>
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Campaign Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Q2 Product Launch"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Description</label>
                <textarea
                  rows={3}
                  placeholder="Brief description..."
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Type</label>
                  <select
                    value={editForm.type}
                    onChange={(e) => setEditForm({ ...editForm, type: e.target.value as CampaignType })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {["Email", "Social", "Webinar", "Content", "Event", "PPC"].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Budget</label>
                  <input
                    type="number"
                    value={editForm.budget}
                    onChange={(e) => setEditForm({ ...editForm, budget: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Start Date</label>
                  <input
                    type="date"
                    value={editForm.startDate}
                    onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">End Date</label>
                  <input
                    type="date"
                    value={editForm.endDate}
                    onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as CampaignStatus | "Draft" })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {["Active", "Paused", "Draft", "Completed"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Owner</label>
                  <select
                    value={editForm.owner}
                    onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {["Sarah Johnson", "Mike Chen", "Emily Davis"].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => { setShowEdit(false); setEditingCampaign(null); }}
                className="rounded-lg border border-border bg-transparent px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                disabled={!editForm.name.trim()}
                className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-foreground/90 disabled:opacity-50"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ========================================
// CAMPAIGN DETAIL SCREEN
// ========================================

function CampaignDetail({
  campaign,
  onBack,
  onToggleStatus,
  onEdit,
}: {
  campaign: Campaign
  onBack: () => void
  onToggleStatus: () => void
  onEdit: () => void
}) {
  const [detailedCampaign, setDetailedCampaign] = useState<Campaign>(campaign)
  const [activeTab, setActiveTab] = useState<"overview" | "targets">("overview")
  const [targets, setTargets] = useState<any[]>([])
  const [loadingTargets, setLoadingTargets] = useState(false)

  const tabs = [
    { key: "overview" as const, label: "Overview" },
    { key: "targets" as const, label: "Targets" },
  ]

  const fetchCampaignDetails = useCallback(async () => {
    try {
      const res = await marketingApi.getCampaignById(campaign.id)
      if (res.success) {
        const c = res.data as any
        setDetailedCampaign({
          ...c,
          status: c.status === 'planned' ? 'Draft' : c.status,
          reach: Number(c.reach) || 0,
          leadsGenerated: Number(c.leads_generated) || 0,
          conversion: Number(c.conversion) || 0,
          budget: Number(c.budget) || 0,
          spent: Number(c.spent) || 0,
          startDate: c.start_date || c.startDate,
          endDate: c.end_date || c.endDate,
        })
      }
    } catch (error) {
      console.error("Failed to fetch campaign details:", error)
    }
  }, [campaign.id])

  const fetchTargets = useCallback(async () => {
    try {
      setLoadingTargets(true)
      const res = await marketingApi.getCampaignTargets(campaign.id)
      if (res.success) setTargets(res.data)
    } catch (error) {
      console.error("Failed to fetch targets:", error)
    } finally {
      setLoadingTargets(false)
    }
  }, [campaign.id])

  useEffect(() => {
    fetchCampaignDetails()
    fetchTargets()
  }, [fetchCampaignDetails, fetchTargets])


  const [showAddTarget, setShowAddTarget] = useState(false)
  const [targetType, setTargetType] = useState<'ContactList' | 'LeadSegment'>('ContactList')
  const [options, setOptions] = useState<{ contactLists: any[], leadSegments: any[] }>({ contactLists: [], leadSegments: [] })
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [selectedTargets, setSelectedTargets] = useState<any[]>([])

  const fetchOptions = useCallback(async () => {
    try {
      setLoadingOptions(true)
      const res = await marketingApi.getTargetOptions()
      if (res && res.success) setOptions(res.data)
    } catch (error) {
      console.error("Failed to fetch target options:", error)
    } finally {
      setLoadingOptions(false)
    }
  }, [])

  useEffect(() => {
    if (showAddTarget) {
      fetchOptions()
      setSelectedTargets([])
    }
  }, [showAddTarget, fetchOptions])

  const toggleTarget = (target: any) => {
    const isSelected = selectedTargets.some(t =>
      t.target_type === target.target_type &&
      t.target_id === target.target_id &&
      t.target_value === target.target_value
    )

    if (isSelected) {
      setSelectedTargets(selectedTargets.filter(t =>
        !(t.target_type === target.target_type && t.target_id === target.target_id && t.target_value === target.target_value)
      ))
    } else {
      setSelectedTargets([...selectedTargets, target])
    }
  }

  const handleBulkAdd = async () => {
    if (selectedTargets.length === 0) return
    try {
      const res = await marketingApi.bulkAddCampaignTargets(campaign.id, selectedTargets)
      if (res.success) {
        fetchTargets()
        fetchCampaignDetails()
        setShowAddTarget(false)
      }
    } catch (error) {
      console.error("Failed to add targets:", error)
    }
  }

  const handleRemoveTarget = async (recordId: string) => {
    try {
      const res = await marketingApi.removeCampaignTarget(campaign.id, recordId)
      if (res.success) {
        fetchTargets()
        fetchCampaignDetails()
      }
    } catch (error) {
      console.error("Failed to remove target:", error)
    }
  }

  const weeklyLeads = campaign.performance?.weeklyData?.map((w) => w.leads) || []
  const weeklyReach = campaign.performance?.weeklyData?.map((w) => w.reach) || []
  const maxWeeklyLeads = weeklyLeads.length > 0 ? Math.max(...weeklyLeads, 1) : 1
  const maxWeeklyReach = weeklyReach.length > 0 ? Math.max(...weeklyReach, 1) : 1

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft size={16} />
          Back to Campaigns
        </button>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">{campaign.name}</h1>
            <span className={cn("rounded-md border px-2.5 py-1 text-xs font-medium", statusColor[campaign.status as string])}>
              {campaign.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {(campaign.status === "Active" || campaign.status === "Paused") && (
              <button
                onClick={onToggleStatus}
                className="flex items-center gap-2 rounded-lg border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                {campaign.status === "Active" ? <Pause size={14} /> : <Play size={14} />}
                {campaign.status === "Active" ? "Pause" : "Resume"}
              </button>
            )}
            <button
              onClick={onEdit}
              className="flex items-center gap-2 rounded-lg border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <Pencil size={14} />
              Edit
            </button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">{campaign.description}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Eye size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Reach</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{formatNumber(detailedCampaign.reach)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Leads</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{formatNumber(detailedCampaign.leadsGenerated)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Target size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Conversion</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{detailedCampaign.conversion}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Budget Used</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {detailedCampaign.budget > 0 ? Math.round((detailedCampaign.spent / detailedCampaign.budget) * 100) : 0}%
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">{formatCurrency(detailedCampaign.spent)} of {formatCurrency(detailedCampaign.budget)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "pb-3 text-sm font-medium transition-colors relative",
                activeTab === tab.key
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
              {activeTab === tab.key && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Campaign Info */}
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-sm font-semibold text-foreground mb-4">Campaign Details</h3>
                <div className="space-y-3">
                  {[
                    { label: "Type", value: campaign.type },
                    { label: "Owner", value: campaign.owner },
                    { label: "Start Date", value: new Date(campaign.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) },
                    { label: "End Date", value: campaign.endDate ? new Date(campaign.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Ongoing" },
                    { label: "Budget", value: formatCurrency(campaign.budget) },
                    { label: "Spent", value: formatCurrency(campaign.spent) },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between py-2 border-b border-border last:border-0">
                      <span className="text-sm text-muted-foreground">{row.label}</span>
                      <span className="text-sm font-medium text-foreground">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Email Metrics */}
              {campaign.type === "Email" && campaign.performance && (
                <div className="rounded-xl border border-border bg-card p-6">
                  <h3 className="text-sm font-semibold text-foreground mb-4">Email Channel Metrics</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: "Open Rate", value: `${campaign.performance.openRate}%`, icon: <Mail size={16} /> },
                      { label: "Click Rate", value: `${campaign.performance.clickRate}%`, icon: <MousePointerClick size={16} /> },
                      { label: "Delivered", value: formatNumber(campaign.performance.delivered), icon: <Calendar size={16} /> },
                      { label: "Converted", value: formatNumber(campaign.performance.converted), icon: <Target size={16} /> },
                    ].map((m) => (
                      <div key={m.label} className="p-3 rounded-lg bg-secondary/30 border border-border/50">
                        <div className="flex items-center gap-2 text-muted-foreground mb-1">
                          {m.icon}
                          <span className="text-[10px] font-medium uppercase tracking-wider">{m.label}</span>
                        </div>
                        <p className="text-lg font-bold text-foreground">{m.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}


        {activeTab === "targets" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Connected Targets</h3>
              <button
                onClick={() => setShowAddTarget(true)}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Plus size={14} />
                Connect Target
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {loadingTargets ? (
                <div className="col-span-full py-12 flex justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : targets.length > 0 ? (
                targets.map((target) => (
                  <div key={target.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between group">
                    <div className="flex-1 flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-lg bg-secondary",
                        target.target_type.includes('List') ? "text-indigo-600" : "text-emerald-600"
                      )}>
                        {target.target_type.includes('List') ? <Mail size={16} /> : <Users size={16} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-foreground">{target.target_name}</p>
                          <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded text-muted-foreground whitespace-nowrap">
                            {target.member_count} {target.target_type === 'LeadSegment' ? 'leads' : 'contacts'}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {target.target_type === 'LeadSegment' ? 'Lead Segment' :
                            target.target_type === 'ContactList' ? 'Contact List' :
                              target.target_type}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveTarget(target.id)}
                      className="p-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="col-span-full py-12 text-center border-2 border-dashed border-border rounded-xl">
                  <Megaphone size={32} className="mx-auto text-muted-foreground/30 mb-3" />
                  <p className="text-sm text-foreground font-medium">No targets connected</p>
                  <p className="text-xs text-muted-foreground mt-1">Connect lists or individual contacts to this campaign.</p>
                </div>
              )}
            </div>

            {/* Add Target Modal */}
            {showAddTarget && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl relative">
                  <button
                    onClick={() => setShowAddTarget(false)}
                    className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"
                  >
                    <Plus size={20} className="rotate-45" />
                  </button>
                  <h2 className="text-lg font-bold text-foreground">Connect Target</h2>
                  <p className="text-sm text-muted-foreground mt-1">Select a list or person to target.</p>

                  <div className="mt-5 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1.5">Target Type</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: 'ContactList', label: 'Contact List' },
                          { key: 'LeadSegment', label: 'Lead Segment' }
                        ].map((t) => (
                          <button
                            key={t.key}
                            onClick={() => { setTargetType(t.key as any); }}
                            className={cn(
                              "px-3 py-2 text-xs font-medium rounded-lg border transition-all",
                              targetType === t.key
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background text-muted-foreground border-border hover:bg-secondary"
                            )}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="max-h-[300px] overflow-y-auto pr-1 space-y-2">
                      <label className="block text-xs font-medium text-muted-foreground mb-1.5 sticky top-0 bg-card py-1">
                        Select {targetType === 'LeadSegment' ? 'Segments' : 'Contact Lists'}
                      </label>

                      {loadingOptions ? (
                        <div className="py-8 flex justify-center">
                          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {targetType === 'LeadSegment' ? (
                            ['Hot', 'Warm', 'Cold'].map((mode) => {
                              const count = options.leadSegments.find(s => s.value === mode)?.member_count || 0
                              const isSelected = selectedTargets.some(t => t.target_type === 'LeadSegment' && t.target_value === mode)
                              return (
                                <button
                                  key={mode}
                                  onClick={() => toggleTarget({ target_id: null, target_type: 'LeadSegment', target_value: mode })}
                                  className={cn(
                                    "w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition-all",
                                    isSelected
                                      ? "bg-primary/5 border-primary text-primary font-medium"
                                      : "bg-background border-border text-foreground hover:bg-secondary"
                                  )}
                                >
                                  <span>{mode}</span>
                                  <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded text-muted-foreground">{count} leads</span>
                                </button>
                              )
                            })
                          ) : (
                            options.contactLists.map((list) => {
                              const isSelected = selectedTargets.some(t => t.target_type === 'ContactList' && t.target_id === list.id)
                              return (
                                <button
                                  key={list.id}
                                  onClick={() => toggleTarget({ target_id: list.id, target_type: 'ContactList', target_value: null })}
                                  className={cn(
                                    "w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition-all",
                                    isSelected
                                      ? "bg-primary/5 border-primary text-primary font-medium"
                                      : "bg-background border-border text-foreground hover:bg-secondary"
                                  )}
                                >
                                  <span>{list.name}</span>
                                  <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded text-muted-foreground">{list.member_count} contacts</span>
                                </button>
                              )
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                      {selectedTargets.length} items selected
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowAddTarget(false)}
                        className="rounded-lg border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleBulkAdd}
                        disabled={selectedTargets.length === 0}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                      >
                        Connect Selected
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
