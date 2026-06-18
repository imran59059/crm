"use client"

import { useState } from "react"
import {
  Plus,
  Search,
  Play,
  Pause,
  Copy,
  MoreHorizontal,
  Mail,
  Clock,
  Users,
  MousePointerClick,
  MessageSquare,
  ArrowUpDown,
  Pencil,
  Trash2,
  BarChart3,
  Zap
} from "lucide-react"
import { cn } from "@/lib/utils"
import { EnrollmentModal } from "./enrollment-modal"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { sequenceApi, Sequence } from "@/lib/api/sequences"
import { useEffect } from "react"
import { toast } from "sonner"
import { useLoadingStore } from "@/lib/store/use-loading-store"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"

interface SequencesListProps {
  onOpenBuilder: (sequenceId: string | null) => void
}

export function SequencesList({ onOpenBuilder }: SequencesListProps) {
  const [sequences, setSequences] = useState<Sequence[]>([])
  const { startLoading, stopLoading } = useLoadingStore()
  const [isLoadingSequences, setIsLoadingSequences] = useState(false)
  const showSkeleton = useDelayedLoading(isLoadingSequences)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [sortField, setSortField] = useState<keyof Sequence>("name")
  const [sortAsc, setSortAsc] = useState(false)

  const fetchSequences = async () => {
    try {
      if (sequences.length === 0) setIsLoadingSequences(true)
      const response = await sequenceApi.getAll()
      if (response.success) {
        setSequences(response.data)
      }
    } catch (error) {
      console.error("Failed to fetch sequences:", error)
      toast.error("Failed to load sequences")
    } finally {
      setIsLoadingSequences(false)
    }
  }

  useEffect(() => {
    fetchSequences()
  }, [])

  const filtered = sequences
    .filter((s) => {
      const matchSearch = (s.name || "").toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === "all" || s.status === statusFilter
      return matchSearch && matchStatus
    })
    .sort((a, b) => {
      if (sortField === "name") {
        return sortAsc ? (a.name || "").localeCompare(b.name || "") : (b.name || "").localeCompare(a.name || "")
      }
      return 0
    })

  const toggleSort = (field: keyof Sequence) => {
    if (sortField === field) {
      setSortAsc(!sortAsc)
    } else {
      setSortField(field)
      setSortAsc(false)
    }
  }

  const toggleStatus = async (id: string, currentStatus: string) => {
    try {
      startLoading("Updating sequence status...")
      const newStatus = currentStatus === "active" ? "paused" : "active"
      const seq = sequences.find(s => s.id === id)
      if (!seq) return

      // To update status, we need to pass current steps as well since backend replaces them
      const fullSeqRes = await sequenceApi.getById(id)
      if (fullSeqRes.success) {
        const response = await sequenceApi.update(id, {
          name: seq.name,
          status: newStatus,
          steps: fullSeqRes.data.steps
        })
        if (response.success) {
          fetchSequences()
          toast.success(`Sequence ${newStatus === "active" ? "activated" : "paused"}`)
        }
      }
    } catch (error) {
      toast.error("Failed to update status")
    } finally {
      stopLoading()
    }
  }

  const cloneSequence = async (id: string) => {
    try {
      startLoading("Cloning sequence...")
      const fullSeqRes = await sequenceApi.getById(id)
      if (fullSeqRes.success) {
        const original = fullSeqRes.data
        const response = await sequenceApi.create({
          name: `${original.name} (Copy)`,
          steps: original.steps
        })
        if (response.success) {
          fetchSequences()
          toast.success("Sequence cloned")
        }
      }
    } catch (error) {
      toast.error("Failed to clone sequence")
    } finally {
      stopLoading()
    }
  }

  const deleteSequence = async (id: string) => {
    if (!confirm("Are you sure you want to delete this sequence?")) return
    try {
      startLoading("Deleting sequence...")
      const response = await sequenceApi.delete(id)
      if (response.success) {
        fetchSequences()
        toast.success("Sequence deleted")
      }
    } catch (error) {
      toast.error("Failed to delete sequence")
    } finally {
      stopLoading()
    }
  }

  const statusCounts = {
    all: sequences.length,
    active: sequences.filter((s) => s.status === "active").length,
    paused: sequences.filter((s) => s.status === "paused").length,
    draft: sequences.filter((s) => s.status === "draft").length,
  }

  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)

  // if (loading) {
  //   return <div className="flex h-64 items-center justify-center text-muted-foreground">Loading sequences...</div>
  // }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground text-balance">Email Sequences</h1>
          <p className="text-sm text-muted-foreground mt-1">Automate multi-step email outreach to nurture and convert leads.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEnrollModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm font-medium text-primary shadow-sm hover:bg-primary/10 transition-all active:scale-95"
          >
            <Zap size={16} />
            Connect Sequence
          </button>
          <button
            onClick={() => onOpenBuilder(null)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Plus size={16} />
            Create Sequence
          </button>
        </div>
      </div>

      <EnrollmentModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        sequences={sequences}
      />

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Mail size={14} />
            <span className="text-xs font-medium uppercase tracking-wide">Total</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{sequences.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-emerald-600 mb-1">
            <Play size={14} />
            <span className="text-xs font-medium uppercase tracking-wide">Active</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{statusCounts.active}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-amber-600 mb-1">
            <Pause size={14} />
            <span className="text-xs font-medium uppercase tracking-wide">Paused</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{statusCounts.paused}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Clock size={14} />
            <span className="text-xs font-medium uppercase tracking-wide">Draft</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{statusCounts.draft}</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search sequences..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-card py-2.5 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "active", "paused", "draft"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors capitalize",
                statusFilter === status
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:bg-secondary",
              )}
            >
              {status} ({statusCounts[status]})
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Desktop Table */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="px-4 py-3 text-left">
                  <button onClick={() => toggleSort("name")} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">
                    Sequence Name <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-center">
                  <button onClick={() => toggleSort("steps")} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground mx-auto">
                    Steps <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-4 py-3 text-center">
                  <button onClick={() => toggleSort("enrolled")} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground mx-auto">
                    Enrolled <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-4 py-3 text-center">
                  <button onClick={() => toggleSort("openRate")} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground mx-auto">
                    Open % <ArrowUpDown size={12} />
                  </button>
                </th>

                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last Edited</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {showSkeleton ? (
                <tr>
                  <td colSpan={8} className="p-0">
                    <SkeletonLoader type="table" count={5} />
                  </td>
                </tr>
              ) : isLoadingSequences ? null : (
                filtered.map((seq) => (
                  <tr key={seq.id} className="border-b border-border last:border-0 hover:bg-secondary/30 transition-colors">
                    <td className="px-4 py-4">
                      <button onClick={() => onOpenBuilder(seq.id)} className="text-sm font-medium text-foreground hover:text-primary transition-colors text-left">
                        {seq.name}
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={seq.status} />
                    </td>
                    <td className="px-4 py-4 text-center text-sm text-muted-foreground">{seq.step_count || 0}</td>
                    <td className="px-4 py-4 text-center">
                      <span className="inline-flex items-center gap-1 text-sm text-foreground">
                        <Users size={13} className="text-muted-foreground" />
                        {Number(seq.enrollment_count || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className={cn("text-sm font-medium", (seq.openRate || 0) > 40 ? "text-emerald-600" : (seq.openRate || 0) > 20 ? "text-foreground" : "text-muted-foreground")}>
                        {seq.openRate && seq.openRate > 0 ? `${seq.openRate}%` : "---"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-muted-foreground">
                      {new Date(seq.updated_at || "").toLocaleDateString()}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {seq.status !== "draft" && (
                          <button
                            onClick={() => toggleStatus(seq.id, seq.status)}
                            title={seq.status === "active" ? "Pause" : "Start"}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                          >
                            {seq.status === "active" ? <Pause size={15} /> : <Play size={15} />}
                          </button>
                        )}
                        <button
                          onClick={() => onOpenBuilder(seq.id)}
                          title="Edit"
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                        >
                          <Pencil size={15} />
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors">
                              <MoreHorizontal size={15} />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => cloneSequence(seq.id)} className="cursor-pointer">
                              <Copy size={14} className="mr-2" /> Clone
                            </DropdownMenuItem>
                            {/* <DropdownMenuItem onClick={() => onOpenBuilder(seq.id)} className="cursor-pointer">
                              <BarChart3 size={14} className="mr-2" /> Analytics
                            </DropdownMenuItem> */}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => deleteSequence(seq.id)} className="cursor-pointer text-destructive">
                              <Trash2 size={14} className="mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="lg:hidden divide-y divide-border">
          {showSkeleton ? (
            <SkeletonLoader type="contact-row" count={3} className="p-4" />
          ) : isLoadingSequences ? null : (
            filtered.map((seq) => (
              <div key={seq.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button onClick={() => onOpenBuilder(seq.id)} className="text-sm font-medium text-foreground hover:text-primary text-left">
                      {seq.name}
                    </button>
                    <div className="flex items-center gap-2 mt-1">
                      <StatusBadge status={seq.status} />
                      <span className="text-xs text-muted-foreground">{seq.step_count || 0} steps</span>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary">
                        <MoreHorizontal size={16} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      {seq.status !== "draft" && (
                        <DropdownMenuItem onClick={() => toggleStatus(seq.id, seq.status)} className="cursor-pointer">
                          {seq.status === "active" ? <Pause size={14} className="mr-2" /> : <Play size={14} className="mr-2" />}
                          {seq.status === "active" ? "Pause" : "Start"}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => onOpenBuilder(seq.id)} className="cursor-pointer">
                        <Pencil size={14} className="mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => cloneSequence(seq.id)} className="cursor-pointer">
                        <Copy size={14} className="mr-2" /> Clone
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => deleteSequence(seq.id)} className="cursor-pointer text-destructive">
                        <Trash2 size={14} className="mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-secondary/50 p-2">
                    <p className="text-xs text-muted-foreground">Enrolled</p>
                    <p className="text-sm font-semibold text-foreground">{seq.enrollment_count || 0}</p>
                  </div>
                  <div className="rounded-lg bg-secondary/50 p-2">
                    <p className="text-xs text-muted-foreground">Open %</p>
                    <p className="text-sm font-semibold text-foreground">{seq.openRate && seq.openRate > 0 ? `${seq.openRate}%` : "---"}</p>
                  </div>

                </div>
                <p className="text-xs text-muted-foreground">Edited {seq.lastEdited}</p>
              </div>
            ))
          )}
        </div>

        {(!isLoadingSequences && !showSkeleton && filtered.length === 0) && (
          <div className="p-12 text-center">
            <Mail size={40} className="mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">No sequences found matching your filters.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        status === "active" && "bg-emerald-50 text-emerald-700",
        status === "paused" && "bg-amber-50 text-amber-700",
        status === "draft" && "bg-secondary text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "active" && "bg-emerald-500",
          status === "paused" && "bg-amber-500",
          status === "draft" && "bg-muted-foreground",
        )}
      />
      {status}
    </span>
  )
}
