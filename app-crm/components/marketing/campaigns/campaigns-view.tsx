"use client"

import { useState } from "react"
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
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// --- Types ---

interface Campaign {
  id: string
  name: string
  description: string
  type: "Email" | "Social" | "Webinar" | "Content" | "Event" | "PPC"
  status: "Active" | "Paused" | "Draft" | "Completed"
  reach: number
  leadsGenerated: number
  conversion: number
  startDate: string
  endDate: string
  budget: number
  spent: number
  owner: string
  audience: { segment: string; count: number }[]
  performance: {
    sent: number
    delivered: number
    opened: number
    clicked: number
    converted: number
    openRate: number
    clickRate: number
    conversionRate: number
    weeklyData: { week: string; leads: number; reach: number }[]
  }
}

// --- Data ---

const initialCampaigns: Campaign[] = [
  {
    id: "1",
    name: "Q1 Product Launch",
    description: "Multi-channel campaign for the new enterprise platform launch targeting mid-market companies.",
    type: "Email",
    status: "Active",
    reach: 24500,
    leadsGenerated: 1842,
    conversion: 7.5,
    startDate: "2026-01-05",
    endDate: "2026-03-31",
    budget: 45000,
    spent: 31200,
    owner: "Sarah Johnson",
    audience: [
      { segment: "Mid-Market Tech", count: 8200 },
      { segment: "Enterprise SaaS", count: 6800 },
      { segment: "Startup Founders", count: 5400 },
      { segment: "Marketing Leaders", count: 4100 },
    ],
    performance: {
      sent: 24500,
      delivered: 23800,
      opened: 9520,
      clicked: 3570,
      converted: 1842,
      openRate: 40.0,
      clickRate: 15.0,
      conversionRate: 7.5,
      weeklyData: [
        { week: "W1", leads: 120, reach: 2200 },
        { week: "W2", leads: 185, reach: 2800 },
        { week: "W3", leads: 210, reach: 3100 },
        { week: "W4", leads: 245, reach: 3400 },
        { week: "W5", leads: 198, reach: 2900 },
        { week: "W6", leads: 265, reach: 3200 },
        { week: "W7", leads: 290, reach: 3500 },
        { week: "W8", leads: 329, reach: 3400 },
      ],
    },
  },
  {
    id: "2",
    name: "Webinar: AI in Sales",
    description: "Educational webinar series on using AI tools to improve sales pipeline and forecasting.",
    type: "Webinar",
    status: "Active",
    reach: 8900,
    leadsGenerated: 623,
    conversion: 7.0,
    startDate: "2026-01-15",
    endDate: "2026-02-28",
    budget: 12000,
    spent: 9400,
    owner: "Mike Chen",
    audience: [
      { segment: "Sales Directors", count: 3200 },
      { segment: "Revenue Ops", count: 2800 },
      { segment: "CRO / VP Sales", count: 2900 },
    ],
    performance: {
      sent: 8900,
      delivered: 8700,
      opened: 4350,
      clicked: 1740,
      converted: 623,
      openRate: 50.0,
      clickRate: 20.0,
      conversionRate: 7.0,
      weeklyData: [
        { week: "W1", leads: 75, reach: 1100 },
        { week: "W2", leads: 98, reach: 1300 },
        { week: "W3", leads: 112, reach: 1400 },
        { week: "W4", leads: 130, reach: 1600 },
        { week: "W5", leads: 105, reach: 1500 },
        { week: "W6", leads: 103, reach: 2000 },
      ],
    },
  },
  {
    id: "3",
    name: "LinkedIn Thought Leadership",
    description: "Sponsored content campaign targeting decision makers in fintech and healthcare verticals.",
    type: "Social",
    status: "Paused",
    reach: 15200,
    leadsGenerated: 412,
    conversion: 2.7,
    startDate: "2025-12-01",
    endDate: "2026-02-15",
    budget: 22000,
    spent: 14800,
    owner: "Emily Davis",
    audience: [
      { segment: "Fintech Leaders", count: 6200 },
      { segment: "Healthcare IT", count: 5100 },
      { segment: "C-Suite Execs", count: 3900 },
    ],
    performance: {
      sent: 15200,
      delivered: 15200,
      opened: 6080,
      clicked: 1520,
      converted: 412,
      openRate: 40.0,
      clickRate: 10.0,
      conversionRate: 2.7,
      weeklyData: [
        { week: "W1", leads: 45, reach: 1800 },
        { week: "W2", leads: 62, reach: 2100 },
        { week: "W3", leads: 78, reach: 2400 },
        { week: "W4", leads: 85, reach: 2600 },
        { week: "W5", leads: 72, reach: 2200 },
        { week: "W6", leads: 70, reach: 4100 },
      ],
    },
  },
  {
    id: "4",
    name: "Year-End Promo Blast",
    description: "Promotional email campaign offering year-end discounts to existing customers and warm leads.",
    type: "Email",
    status: "Completed",
    reach: 32000,
    leadsGenerated: 2150,
    conversion: 6.7,
    startDate: "2025-11-15",
    endDate: "2025-12-31",
    budget: 18000,
    spent: 17500,
    owner: "Sarah Johnson",
    audience: [
      { segment: "Existing Customers", count: 12000 },
      { segment: "Warm Leads", count: 11000 },
      { segment: "Newsletter Subs", count: 9000 },
    ],
    performance: {
      sent: 32000,
      delivered: 31200,
      opened: 14040,
      clicked: 4680,
      converted: 2150,
      openRate: 45.0,
      clickRate: 15.0,
      conversionRate: 6.7,
      weeklyData: [
        { week: "W1", leads: 280, reach: 4200 },
        { week: "W2", leads: 340, reach: 5100 },
        { week: "W3", leads: 410, reach: 5800 },
        { week: "W4", leads: 380, reach: 5500 },
        { week: "W5", leads: 350, reach: 5200 },
        { week: "W6", leads: 390, reach: 6200 },
      ],
    },
  },
  {
    id: "5",
    name: "Partner Co-Marketing",
    description: "Joint campaign with integration partners to cross-sell into each other's customer bases.",
    type: "Content",
    status: "Draft",
    reach: 0,
    leadsGenerated: 0,
    conversion: 0,
    startDate: "2026-03-01",
    endDate: "2026-04-30",
    budget: 30000,
    spent: 0,
    owner: "Mike Chen",
    audience: [
      { segment: "Partner Customers", count: 0 },
      { segment: "Own Customers", count: 0 },
    ],
    performance: {
      sent: 0,
      delivered: 0,
      opened: 0,
      clicked: 0,
      converted: 0,
      openRate: 0,
      clickRate: 0,
      conversionRate: 0,
      weeklyData: [],
    },
  },
  {
    id: "6",
    name: "Google Ads - Enterprise",
    description: "PPC campaign targeting enterprise CRM search terms with dedicated landing pages.",
    type: "PPC",
    status: "Active",
    reach: 41000,
    leadsGenerated: 980,
    conversion: 2.4,
    startDate: "2026-01-01",
    endDate: "2026-06-30",
    budget: 60000,
    spent: 22400,
    owner: "Emily Davis",
    audience: [
      { segment: "Enterprise Buyers", count: 18000 },
      { segment: "IT Decision Makers", count: 14000 },
      { segment: "CRM Evaluators", count: 9000 },
    ],
    performance: {
      sent: 41000,
      delivered: 41000,
      opened: 12300,
      clicked: 4100,
      converted: 980,
      openRate: 30.0,
      clickRate: 10.0,
      conversionRate: 2.4,
      weeklyData: [
        { week: "W1", leads: 95, reach: 4200 },
        { week: "W2", leads: 110, reach: 4800 },
        { week: "W3", leads: 125, reach: 5100 },
        { week: "W4", leads: 140, reach: 5600 },
        { week: "W5", leads: 130, reach: 5200 },
        { week: "W6", leads: 145, reach: 5500 },
        { week: "W7", leads: 118, reach: 5300 },
        { week: "W8", leads: 117, reach: 5300 },
      ],
    },
  },
]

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
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("All")
  const [showCreate, setShowCreate] = useState(false)
  const [newCampaign, setNewCampaign] = useState({
    name: "",
    description: "",
    type: "Email" as Campaign["type"],
    budget: "",
    startDate: "",
    endDate: "",
    owner: "Sarah Johnson",
  })

  const filtered = campaigns.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === "All" || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalReach = campaigns.reduce((s, c) => s + c.reach, 0)
  const totalLeads = campaigns.reduce((s, c) => s + c.leadsGenerated, 0)
  const activeCampaigns = campaigns.filter((c) => c.status === "Active").length

  function handleCreate() {
    if (!newCampaign.name.trim()) return
    const created: Campaign = {
      id: Date.now().toString(),
      name: newCampaign.name,
      description: newCampaign.description,
      type: newCampaign.type,
      status: "Draft",
      reach: 0,
      leadsGenerated: 0,
      conversion: 0,
      startDate: newCampaign.startDate || new Date().toISOString().split("T")[0],
      endDate: newCampaign.endDate || "",
      budget: Number(newCampaign.budget) || 0,
      spent: 0,
      owner: newCampaign.owner,
      audience: [],
      performance: {
        sent: 0, delivered: 0, opened: 0, clicked: 0, converted: 0,
        openRate: 0, clickRate: 0, conversionRate: 0, weeklyData: [],
      },
    }
    setCampaigns([created, ...campaigns])
    setNewCampaign({ name: "", description: "", type: "Email", budget: "", startDate: "", endDate: "", owner: "Sarah Johnson" })
    setShowCreate(false)
  }

  function handleToggleStatus(id: string) {
    setCampaigns(campaigns.map((c) =>
      c.id === id
        ? { ...c, status: c.status === "Active" ? "Paused" : c.status === "Paused" ? "Active" : c.status }
        : c
    ))
  }

  function handleDelete(id: string) {
    setCampaigns(campaigns.filter((c) => c.id !== id))
    if (selectedCampaign?.id === id) setSelectedCampaign(null)
  }

  function handleDuplicate(campaign: Campaign) {
    const dup: Campaign = {
      ...campaign,
      id: Date.now().toString(),
      name: `${campaign.name} (Copy)`,
      status: "Draft",
      reach: 0,
      leadsGenerated: 0,
      conversion: 0,
      spent: 0,
      performance: { ...campaign.performance, sent: 0, delivered: 0, opened: 0, clicked: 0, converted: 0, weeklyData: [] },
    }
    setCampaigns([dup, ...campaigns])
  }

  // --- Detail View ---
  if (selectedCampaign) {
    return (
      <CampaignDetail
        campaign={selectedCampaign}
        onBack={() => setSelectedCampaign(null)}
        onToggleStatus={() => {
          handleToggleStatus(selectedCampaign.id)
          setSelectedCampaign({
            ...selectedCampaign,
            status: selectedCampaign.status === "Active" ? "Paused" : selectedCampaign.status === "Paused" ? "Active" : selectedCampaign.status,
          })
        }}
      />
    )
  }

  // --- Overview ---
  return (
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
                  <span className={cn("rounded-md border px-2 py-0.5 text-xs font-medium", statusColor[campaign.status])}>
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
                      onClick={(e) => { e.stopPropagation(); handleToggleStatus(campaign.id) }}
                      className="cursor-pointer"
                    >
                      {campaign.status === "Active" ? <Pause size={14} className="mr-2" /> : <Play size={14} className="mr-2" />}
                      {campaign.status === "Active" ? "Pause" : "Resume"}
                    </DropdownMenuItem>
                  )}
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

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Megaphone size={40} className="text-muted-foreground/40" />
          <p className="mt-3 text-sm font-medium text-muted-foreground">No campaigns found</p>
          <p className="mt-1 text-xs text-muted-foreground">Try adjusting your search or filters.</p>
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
                    onChange={(e) => setNewCampaign({ ...newCampaign, type: e.target.value as Campaign["type"] })}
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
    </div>
  )
}

// ========================================
// CAMPAIGN DETAIL SCREEN
// ========================================

function CampaignDetail({
  campaign,
  onBack,
  onToggleStatus,
}: {
  campaign: Campaign
  onBack: () => void
  onToggleStatus: () => void
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "audience" | "performance">("overview")
  const tabs = [
    { key: "overview" as const, label: "Overview" },
    { key: "audience" as const, label: "Audience" },
    { key: "performance" as const, label: "Performance" },
  ]

  const maxWeeklyLeads = Math.max(...(campaign.performance.weeklyData.map((w) => w.leads)), 1)
  const maxWeeklyReach = Math.max(...(campaign.performance.weeklyData.map((w) => w.reach)), 1)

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
            <span className={cn("rounded-md border px-2.5 py-1 text-xs font-medium", statusColor[campaign.status])}>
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
            <button className="flex items-center gap-2 rounded-lg border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary">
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
          <p className="mt-2 text-2xl font-bold text-foreground">{formatNumber(campaign.reach)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Leads</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{formatNumber(campaign.leadsGenerated)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Target size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Conversion</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{campaign.conversion}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Budget Used</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {campaign.budget > 0 ? Math.round((campaign.spent / campaign.budget) * 100) : 0}%
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">{formatCurrency(campaign.spent)} of {formatCurrency(campaign.budget)}</p>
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
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4">Delivery Metrics</h3>
              <div className="space-y-4">
                {[
                  { label: "Sent", value: formatNumber(campaign.performance.sent), icon: Mail },
                  { label: "Delivered", value: formatNumber(campaign.performance.delivered), icon: Mail },
                  { label: "Opened", value: `${formatNumber(campaign.performance.opened)} (${campaign.performance.openRate}%)`, icon: Eye },
                  { label: "Clicked", value: `${formatNumber(campaign.performance.clicked)} (${campaign.performance.clickRate}%)`, icon: MousePointerClick },
                  { label: "Converted", value: `${formatNumber(campaign.performance.converted)} (${campaign.performance.conversionRate}%)`, icon: Target },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="flex items-center gap-2.5">
                      <row.icon size={15} className="text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{row.label}</span>
                    </div>
                    <span className="text-sm font-medium text-foreground">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "audience" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-sm font-semibold text-foreground mb-4">Audience Segments</h3>
            {campaign.audience.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users size={32} className="text-muted-foreground/40" />
                <p className="mt-3 text-sm text-muted-foreground">No audience segments defined yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {campaign.audience.map((seg) => {
                  const totalAudience = campaign.audience.reduce((s, a) => s + a.count, 0)
                  const pct = totalAudience > 0 ? (seg.count / totalAudience) * 100 : 0
                  return (
                    <div key={seg.segment}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="font-medium text-foreground">{seg.segment}</span>
                        <span className="text-muted-foreground">{formatNumber(seg.count)} ({pct.toFixed(1)}%)</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-foreground/50 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Audience Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Segments</p>
              <p className="mt-1.5 text-xl font-bold text-foreground">{campaign.audience.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Audience</p>
              <p className="mt-1.5 text-xl font-bold text-foreground">
                {formatNumber(campaign.audience.reduce((s, a) => s + a.count, 0))}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Largest Segment</p>
              <p className="mt-1.5 text-xl font-bold text-foreground">
                {campaign.audience.length > 0
                  ? campaign.audience.reduce((a, b) => (a.count > b.count ? a : b)).segment
                  : "N/A"}
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === "performance" && (
        <div className="space-y-6">
          {campaign.performance.weeklyData.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <TrendingUp size={32} className="text-muted-foreground/40" />
                <p className="mt-3 text-sm text-muted-foreground">No performance data yet. Start the campaign to track results.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Leads per Week */}
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-sm font-semibold text-foreground mb-5">Leads Generated per Week</h3>
                <div className="flex items-end gap-2 h-48">
                  {campaign.performance.weeklyData.map((w) => (
                    <div key={w.week} className="flex-1 flex flex-col items-center gap-1.5">
                      <span className="text-xs font-medium text-foreground">{w.leads}</span>
                      <div
                        className="w-full rounded-t-md bg-foreground/70 transition-all hover:bg-foreground"
                        style={{ height: `${(w.leads / maxWeeklyLeads) * 100}%`, minHeight: 4 }}
                      />
                      <span className="text-xs text-muted-foreground">{w.week}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reach per Week */}
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-sm font-semibold text-foreground mb-5">Reach per Week</h3>
                <div className="flex items-end gap-2 h-48">
                  {campaign.performance.weeklyData.map((w) => (
                    <div key={w.week} className="flex-1 flex flex-col items-center gap-1.5">
                      <span className="text-xs font-medium text-foreground">{formatNumber(w.reach)}</span>
                      <div
                        className="w-full rounded-t-md bg-foreground/30 transition-all hover:bg-foreground/50"
                        style={{ height: `${(w.reach / maxWeeklyReach) * 100}%`, minHeight: 4 }}
                      />
                      <span className="text-xs text-muted-foreground">{w.week}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Conversion Funnel */}
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-sm font-semibold text-foreground mb-5">Conversion Funnel</h3>
                <div className="space-y-3">
                  {[
                    { label: "Sent", value: campaign.performance.sent },
                    { label: "Delivered", value: campaign.performance.delivered },
                    { label: "Opened", value: campaign.performance.opened },
                    { label: "Clicked", value: campaign.performance.clicked },
                    { label: "Converted", value: campaign.performance.converted },
                  ].map((step, i, arr) => {
                    const maxVal = arr[0].value || 1
                    const pct = (step.value / maxVal) * 100
                    const dropOff = i > 0 && arr[i - 1].value > 0
                      ? ((1 - step.value / arr[i - 1].value) * 100).toFixed(1)
                      : null
                    return (
                      <div key={step.label}>
                        <div className="flex justify-between text-sm mb-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">{step.label}</span>
                            {dropOff && (
                              <span className="text-xs text-muted-foreground">(-{dropOff}%)</span>
                            )}
                          </div>
                          <span className="text-muted-foreground">{formatNumber(step.value)}</span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-foreground/60 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
