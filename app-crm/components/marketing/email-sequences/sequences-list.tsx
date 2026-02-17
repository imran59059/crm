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
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface Sequence {
  id: string
  name: string
  status: "active" | "paused" | "draft"
  steps: number
  enrolled: number
  openRate: number
  replyRate: number
  lastEdited: string
}

const initialSequences: Sequence[] = [
  {
    id: "1",
    name: "Inbound Lead Nurture",
    status: "active",
    steps: 5,
    enrolled: 342,
    openRate: 48.2,
    replyRate: 12.5,
    lastEdited: "2 hours ago",
  },
  {
    id: "2",
    name: "Enterprise Outbound Cadence",
    status: "active",
    steps: 7,
    enrolled: 156,
    openRate: 35.8,
    replyRate: 8.3,
    lastEdited: "1 day ago",
  },
  {
    id: "3",
    name: "Post-Demo Follow-up",
    status: "paused",
    steps: 3,
    enrolled: 89,
    openRate: 62.1,
    replyRate: 22.4,
    lastEdited: "3 days ago",
  },
  {
    id: "4",
    name: "Re-engagement Campaign",
    status: "draft",
    steps: 4,
    enrolled: 0,
    openRate: 0,
    replyRate: 0,
    lastEdited: "5 days ago",
  },
  {
    id: "5",
    name: "Trial Expiry Reminder",
    status: "active",
    steps: 3,
    enrolled: 210,
    openRate: 55.6,
    replyRate: 18.9,
    lastEdited: "1 week ago",
  },
  {
    id: "6",
    name: "Cold Outreach - SMB",
    status: "paused",
    steps: 6,
    enrolled: 412,
    openRate: 28.3,
    replyRate: 5.1,
    lastEdited: "2 weeks ago",
  },
]

interface SequencesListProps {
  onOpenBuilder: (sequenceId: string | null) => void
}

export function SequencesList({ onOpenBuilder }: SequencesListProps) {
  const [sequences, setSequences] = useState<Sequence[]>(initialSequences)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [sortField, setSortField] = useState<keyof Sequence>("lastEdited")
  const [sortAsc, setSortAsc] = useState(false)

  const filtered = sequences
    .filter((s) => {
      const matchSearch = s.name.toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === "all" || s.status === statusFilter
      return matchSearch && matchStatus
    })
    .sort((a, b) => {
      if (sortField === "name") {
        return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
      }
      if (sortField === "enrolled" || sortField === "openRate" || sortField === "replyRate" || sortField === "steps") {
        return sortAsc
          ? (a[sortField] as number) - (b[sortField] as number)
          : (b[sortField] as number) - (a[sortField] as number)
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

  const toggleStatus = (id: string) => {
    setSequences((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          if (s.status === "active") return { ...s, status: "paused" as const }
          if (s.status === "paused") return { ...s, status: "active" as const }
        }
        return s
      }),
    )
  }

  const cloneSequence = (id: string) => {
    const original = sequences.find((s) => s.id === id)
    if (!original) return
    const clone: Sequence = {
      ...original,
      id: Date.now().toString(),
      name: `${original.name} (Copy)`,
      status: "draft",
      enrolled: 0,
      openRate: 0,
      replyRate: 0,
      lastEdited: "Just now",
    }
    setSequences((prev) => [clone, ...prev])
  }

  const deleteSequence = (id: string) => {
    setSequences((prev) => prev.filter((s) => s.id !== id))
  }

  const statusCounts = {
    all: sequences.length,
    active: sequences.filter((s) => s.status === "active").length,
    paused: sequences.filter((s) => s.status === "paused").length,
    draft: sequences.filter((s) => s.status === "draft").length,
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground text-balance">Email Sequences</h1>
          <p className="text-sm text-muted-foreground mt-1">Automate multi-step email outreach to nurture and convert leads.</p>
        </div>
        <button
          onClick={() => onOpenBuilder(null)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          <Plus size={16} />
          Create Sequence
        </button>
      </div>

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
                <th className="px-4 py-3 text-center">
                  <button onClick={() => toggleSort("replyRate")} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground mx-auto">
                    Reply % <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last Edited</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((seq) => (
                <tr key={seq.id} className="border-b border-border last:border-0 hover:bg-secondary/30 transition-colors">
                  <td className="px-4 py-4">
                    <button onClick={() => onOpenBuilder(seq.id)} className="text-sm font-medium text-foreground hover:text-primary transition-colors text-left">
                      {seq.name}
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={seq.status} />
                  </td>
                  <td className="px-4 py-4 text-center text-sm text-muted-foreground">{seq.steps}</td>
                  <td className="px-4 py-4 text-center">
                    <span className="inline-flex items-center gap-1 text-sm text-foreground">
                      <Users size={13} className="text-muted-foreground" />
                      {seq.enrolled.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className={cn("text-sm font-medium", seq.openRate > 40 ? "text-emerald-600" : seq.openRate > 20 ? "text-foreground" : "text-muted-foreground")}>
                      {seq.openRate > 0 ? `${seq.openRate}%` : "---"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className={cn("text-sm font-medium", seq.replyRate > 15 ? "text-emerald-600" : seq.replyRate > 8 ? "text-foreground" : "text-muted-foreground")}>
                      {seq.replyRate > 0 ? `${seq.replyRate}%` : "---"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">{seq.lastEdited}</td>
                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {seq.status !== "draft" && (
                        <button
                          onClick={() => toggleStatus(seq.id)}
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
                          <DropdownMenuItem onClick={() => onOpenBuilder(seq.id)} className="cursor-pointer">
                            <BarChart3 size={14} className="mr-2" /> Analytics
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => deleteSequence(seq.id)} className="cursor-pointer text-destructive">
                            <Trash2 size={14} className="mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="lg:hidden divide-y divide-border">
          {filtered.map((seq) => (
            <div key={seq.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <button onClick={() => onOpenBuilder(seq.id)} className="text-sm font-medium text-foreground hover:text-primary text-left">
                    {seq.name}
                  </button>
                  <div className="flex items-center gap-2 mt-1">
                    <StatusBadge status={seq.status} />
                    <span className="text-xs text-muted-foreground">{seq.steps} steps</span>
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
                      <DropdownMenuItem onClick={() => toggleStatus(seq.id)} className="cursor-pointer">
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
                  <p className="text-sm font-semibold text-foreground">{seq.enrolled}</p>
                </div>
                <div className="rounded-lg bg-secondary/50 p-2">
                  <p className="text-xs text-muted-foreground">Open %</p>
                  <p className="text-sm font-semibold text-foreground">{seq.openRate > 0 ? `${seq.openRate}%` : "---"}</p>
                </div>
                <div className="rounded-lg bg-secondary/50 p-2">
                  <p className="text-xs text-muted-foreground">Reply %</p>
                  <p className="text-sm font-semibold text-foreground">{seq.replyRate > 0 ? `${seq.replyRate}%` : "---"}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Edited {seq.lastEdited}</p>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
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
