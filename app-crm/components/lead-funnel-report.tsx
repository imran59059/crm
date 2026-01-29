"use client"

import { useState } from "react"
import {
  Users,
  UserCheck,
  TrendingDown,
  AlertTriangle,
  Download,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Check,
  Filter,
  X,
  Calendar,
  ArrowDown,
  Clock,
  TrendingUp,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from "recharts"

// Saved views
const savedViews = ["Default View", "Marketing View", "Sales View", "Monthly Review"]

// Funnel stages with complete data
const funnelStages = [
  { id: "new", label: "New", count: 3240, color: "#64748b" },
  { id: "contacted", label: "Contacted", count: 2456, color: "#3b82f6" },
  { id: "qualified", label: "Qualified", count: 1124, color: "#8b5cf6" },
  { id: "disqualified", label: "Disqualified", count: 412, color: "#ef4444" },
]

// Stage progression data for bar chart
const stageProgressionData = [
  { transition: "New → Contacted", rate: 75.8, leads: 2456 },
  { transition: "Contacted → Qualified", rate: 45.8, leads: 1124 },
  { transition: "Qualified → Won", rate: 34.2, leads: 384 },
]

// Trend data over time
const trendData = [
  { month: "Jan", new: 2800, contacted: 2100, qualified: 980, disqualified: 340 },
  { month: "Feb", new: 2950, contacted: 2200, qualified: 1020, disqualified: 360 },
  { month: "Mar", new: 3100, contacted: 2350, qualified: 1080, disqualified: 380 },
  { month: "Apr", new: 3050, contacted: 2300, qualified: 1050, disqualified: 370 },
  { month: "May", new: 3180, contacted: 2420, qualified: 1100, disqualified: 400 },
  { month: "Jun", new: 3240, contacted: 2456, qualified: 1124, disqualified: 412 },
]

// Stage level table data
const stageTableData = [
  { stage: "New", entered: 3240, exited: 2456, dropOff: 24.2, avgTime: "1.2 days" },
  { stage: "Contacted", entered: 2456, exited: 1536, dropOff: 37.5, avgTime: "3.4 days" },
  { stage: "Qualified", entered: 1124, exited: 712, dropOff: 36.7, avgTime: "5.8 days" },
  { stage: "Disqualified", entered: 412, exited: 412, dropOff: 0, avgTime: "N/A" },
]

interface Insight {
  type: "critical" | "warning" | "success"
  title: string
  description: string
  action?: string
}

// Insights data
const insights: Insight[] = [
  {
    type: "critical",
    title: "Highest drop-off between Contacted and Qualified",
    description: "37.5% of contacted leads are not qualifying. Review lead scoring criteria and follow-up timing.",
    action: "Review qualification criteria",
  },
  {
    type: "warning",
    title: "Leads from Ads disqualify 2x faster",
    description: "Ad-sourced leads have a 28% disqualification rate vs 14% from Email campaigns.",
    action: "Audit ad targeting",
  },
  {
    type: "success",
    title: "Email leads show strong progression",
    description: "Leads from Email campaigns have a 52% qualification rate, highest among all sources.",
  },
]

// Lead sources for filter
const leadSources = ["All Sources", "Organic Search", "Paid Ads", "Email", "Referral", "Social Media", "Direct"]
const owners = ["All Owners", "John Smith", "Sarah Johnson", "Mike Chen", "Emily Davis", "Alex Wilson"]
const statuses = ["All Statuses", "Active", "Stalled", "At Risk", "Won", "Lost"]

export function LeadFunnelReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [owner, setOwner] = useState("All Owners")
  const [status, setStatus] = useState("All Statuses")
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  // Calculate KPIs
  const totalLeads = funnelStages[0].count
  const qualifiedLeads = funnelStages.find(s => s.id === "qualified")?.count || 0
  const disqualifiedLeads = funnelStages.find(s => s.id === "disqualified")?.count || 0
  const qualificationRate = ((qualifiedLeads / totalLeads) * 100).toFixed(1)
  const disqualificationRate = ((disqualifiedLeads / totalLeads) * 100).toFixed(1)

  // Find largest drop-off stage
  const dropOffs = stageTableData.filter(s => s.dropOff > 0).sort((a, b) => b.dropOff - a.dropOff)
  const largestDropOff = dropOffs[0]?.stage || "N/A"

  const toggleSource = (source: string) => {
    if (source === "All Sources") {
      setSelectedSources(["All Sources"])
    } else {
      const newSources = selectedSources.filter(s => s !== "All Sources")
      if (newSources.includes(source)) {
        const filtered = newSources.filter(s => s !== source)
        setSelectedSources(filtered.length === 0 ? ["All Sources"] : filtered)
      } else {
        setSelectedSources([...newSources, source])
      }
    }
  }

  // Calculate funnel widths
  const maxCount = Math.max(...funnelStages.map(s => s.count))

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            {/* <h1 className="text-xl md:text-2xl font-semibold text-slate-900">Lead Funnel Tracking</h1>
            <p className="text-sm text-slate-500 mt-1">Track lead movement and drop-offs across qualification stages</p> */}
          </div>
          <div className="flex items-center gap-3">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 bg-transparent">
                  <Bookmark size={14} />
                  <span className="hidden sm:inline">{currentView}</span>
                  <ChevronDown size={14} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {savedViews.map((view) => (
                  <DropdownMenuItem
                    key={view}
                    onClick={() => setCurrentView(view)}
                    className="cursor-pointer"
                  >
                    {view === currentView && <Check size={14} className="mr-2" />}
                    {view !== currentView && <span className="mr-6" />}
                    {view}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Export Button */}
            <Button variant="outline" className="gap-2 bg-transparent">
              <Download size={14} />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[160px] bg-white">
              <Calendar size={14} className="mr-2 text-slate-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Last 7 Days">Last 7 Days</SelectItem>
              <SelectItem value="Last 30 Days">Last 30 Days</SelectItem>
              <SelectItem value="Last 90 Days">Last 90 Days</SelectItem>
              <SelectItem value="This Year">This Year</SelectItem>
              <SelectItem value="Custom">Custom Range</SelectItem>
            </SelectContent>
          </Select>

          {/* Lead Source Multi-Select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-white">
                <Filter size={14} />
                {selectedSources.includes("All Sources") ? "All Sources" : `${selectedSources.length} Sources`}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {leadSources.map((source) => (
                <DropdownMenuItem
                  key={source}
                  onClick={() => toggleSource(source)}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 rounded border mr-2 flex items-center justify-center",
                    selectedSources.includes(source) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                  )}>
                    {selectedSources.includes(source) && <Check size={12} className="text-white" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Owner */}
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="w-[160px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {owners.map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status */}
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[140px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statuses.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear Filters */}
          {(dateRange !== "Last 30 Days" || !selectedSources.includes("All Sources") || owner !== "All Owners" || status !== "All Statuses") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDateRange("Last 30 Days")
                setSelectedSources(["All Sources"])
                setOwner("All Owners")
                setStatus("All Statuses")
              }}
              className="text-slate-500 hover:text-slate-700"
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Filter Button */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3">
        <Button
          variant="outline"
          className="w-full justify-between bg-transparent"
          onClick={() => setMobileFiltersOpen(true)}
        >
          <span className="flex items-center gap-2">
            <Filter size={16} />
            Filters
          </span>
          <ChevronDown size={16} />
        </Button>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">Filters</h3>
              <Button variant="ghost" size="sm" onClick={() => setMobileFiltersOpen(false)}>
                <X size={20} />
              </Button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Date Range</label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Last 7 Days">Last 7 Days</SelectItem>
                    <SelectItem value="Last 30 Days">Last 30 Days</SelectItem>
                    <SelectItem value="Last 90 Days">Last 90 Days</SelectItem>
                    <SelectItem value="This Year">This Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Lead Source</label>
                <div className="flex flex-wrap gap-2">
                  {leadSources.map((source) => (
                    <button
                      key={source}
                      onClick={() => toggleSource(source)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedSources.includes(source)
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white text-slate-600 border-slate-200"
                      )}
                    >
                      {source}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Owner</label>
                <Select value={owner} onValueChange={setOwner}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {owners.map((o) => (
                      <SelectItem key={o} value={o}>{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Status</label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statuses.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full mt-4" onClick={() => setMobileFiltersOpen(false)}>
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-4 md:p-6 space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Leads */}
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">Total Leads Entered</p>
                <p className="text-2xl font-semibold text-slate-900 mt-1">{totalLeads.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp size={14} className="text-emerald-500" />
                  <span className="text-xs text-emerald-600 font-medium">+12.4%</span>
                  <span className="text-xs text-slate-400">vs last period</span>
                </div>
              </div>
              <div className="p-2 bg-slate-100 rounded-lg">
                <Users size={20} className="text-slate-600" />
              </div>
            </div>
          </div>

          {/* Qualification Rate */}
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">Qualification Rate</p>
                <p className="text-2xl font-semibold text-slate-900 mt-1">{qualificationRate}%</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp size={14} className="text-emerald-500" />
                  <span className="text-xs text-emerald-600 font-medium">+2.1%</span>
                  <span className="text-xs text-slate-400">vs last period</span>
                </div>
              </div>
              <div className="p-2 bg-emerald-100 rounded-lg">
                <UserCheck size={20} className="text-emerald-600" />
              </div>
            </div>
          </div>

          {/* Disqualification Rate */}
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">Disqualification Rate</p>
                <p className="text-2xl font-semibold text-slate-900 mt-1">{disqualificationRate}%</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingDown size={14} className="text-amber-500" />
                  <span className="text-xs text-amber-600 font-medium">+0.8%</span>
                  <span className="text-xs text-slate-400">vs last period</span>
                </div>
              </div>
              <div className="p-2 bg-red-100 rounded-lg">
                <TrendingDown size={20} className="text-red-600" />
              </div>
            </div>
          </div>

          {/* Largest Drop-Off Stage */}
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">Largest Drop-Off Stage</p>
                <p className="text-2xl font-semibold text-slate-900 mt-1">{largestDropOff}</p>
                <div className="flex items-center gap-1 mt-2">
                  <span className="text-xs text-slate-500">{dropOffs[0]?.dropOff}% drop-off rate</span>
                </div>
              </div>
              <div className="p-2 bg-amber-100 rounded-lg">
                <AlertTriangle size={20} className="text-amber-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Primary Visualization - Lead Lifecycle Funnel */}
        <div className="bg-white rounded-lg border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-6">Lead Lifecycle Funnel</h3>

          <div className="flex flex-col items-center space-y-1">
            {funnelStages.map((stage, index) => {
              const widthPercent = (stage.count / maxCount) * 100
              const prevStage = index > 0 ? funnelStages[index - 1] : null
              const dropOff = prevStage
                ? (((prevStage.count - stage.count) / prevStage.count) * 100).toFixed(1)
                : null

              return (
                <div key={stage.id} className="w-full max-w-3xl">
                  {/* Drop-off indicator */}
                  {dropOff && Number(dropOff) > 0 && (
                    <div className="flex items-center justify-center py-2">
                      <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-full">
                        <ArrowDown size={12} className="text-slate-400" />
                        <span className="text-xs text-red-500 font-medium">-{dropOff}%</span>
                        <span className="text-xs text-slate-400">drop-off</span>
                      </div>
                    </div>
                  )}

                  {/* Stage bar */}
                  <div className="flex items-center gap-4">
                    <div className="w-24 md:w-32 shrink-0 text-right">
                      <p className="text-sm font-medium text-slate-700">{stage.label}</p>
                    </div>
                    <div className="flex-1 flex justify-center">
                      <div
                        className="h-14 md:h-16 rounded-lg transition-all duration-500 flex items-center justify-center relative overflow-hidden"
                        style={{
                          width: `${Math.max(widthPercent, 20)}%`,
                          backgroundColor: stage.color
                        }}
                      >
                        <span className="text-white text-sm md:text-base font-semibold z-10">
                          {stage.count.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="w-20 md:w-24 shrink-0">
                      <p className="text-sm font-semibold text-slate-700">
                        {((stage.count / funnelStages[0].count) * 100).toFixed(1)}%
                      </p>
                      <p className="text-xs text-slate-400">of total</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Funnel Summary */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-center gap-6 text-center">
            <div>
              <p className="text-sm text-slate-500">Overall Qualification Rate</p>
              <p className="text-2xl font-semibold text-emerald-600">{qualificationRate}%</p>
            </div>
            <div className="hidden sm:block w-px h-10 bg-slate-200" />
            <div>
              <p className="text-sm text-slate-500">Total Qualified</p>
              <p className="text-2xl font-semibold text-slate-900">{qualifiedLeads.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Secondary Visualizations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Stage Progression Breakdown */}
          <div className="bg-white rounded-lg border border-slate-200 p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Stage Progression Breakdown</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageProgressionData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="transition" width={120} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: any) => [`${value}%`, "Conversion Rate"]}
                    contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0" }}
                  />
                  <Bar dataKey="rate" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Funnel Trend Over Time */}
          <div className="bg-white rounded-lg border border-slate-200 p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Funnel Trend Over Time</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0" }} />
                  <Legend />
                  <Area type="monotone" dataKey="new" stackId="1" stroke="#64748b" fill="#64748b" fillOpacity={0.6} name="New" />
                  <Area type="monotone" dataKey="contacted" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} name="Contacted" />
                  <Area type="monotone" dataKey="qualified" stackId="1" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} name="Qualified" />
                  <Area type="monotone" dataKey="disqualified" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} name="Disqualified" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Insights Panel */}
        <div className="bg-white rounded-lg border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Funnel Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {insights.map((insight, index) => (
              <div
                key={index}
                className={cn(
                  "p-4 rounded-lg border-l-4",
                  insight.type === "critical" && "bg-red-50 border-red-500",
                  insight.type === "warning" && "bg-amber-50 border-amber-500",
                  insight.type === "success" && "bg-emerald-50 border-emerald-500"
                )}
              >
                <h4 className="text-sm font-semibold text-slate-900 mb-1">{insight.title}</h4>
                <p className="text-xs text-slate-600 mb-3">{insight.description}</p>
                {insight.action && (
                  <button className={cn(
                    "text-xs font-medium",
                    insight.type === "critical" && "text-red-600 hover:text-red-700",
                    insight.type === "warning" && "text-amber-600 hover:text-amber-700",
                    insight.type === "success" && "text-emerald-600 hover:text-emerald-700"
                  )}>
                    {insight.action} →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Collapsible Stage-Level Table */}
        <div className="bg-white rounded-lg border border-slate-200">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Clock size={18} className="text-slate-400" />
              <span className="font-semibold text-slate-900">Stage-Level Breakdown</span>
              <span className="text-sm text-slate-500">({stageTableData.length} stages)</span>
            </div>
            {tableExpanded ? (
              <ChevronUp size={20} className="text-slate-400" />
            ) : (
              <ChevronDown size={20} className="text-slate-400" />
            )}
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Stage</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Leads Entered</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Leads Exited</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Drop-Off %</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Avg Time in Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stageTableData.map((row, index) => (
                      <tr key={index} className="hover:bg-slate-50">
                        <td className="px-5 py-4 text-sm font-medium text-slate-900">{row.stage}</td>
                        <td className="px-5 py-4 text-sm text-slate-600 text-right">{row.entered.toLocaleString()}</td>
                        <td className="px-5 py-4 text-sm text-slate-600 text-right">{row.exited.toLocaleString()}</td>
                        <td className="px-5 py-4 text-right">
                          <span className={cn(
                            "text-sm font-medium",
                            row.dropOff > 30 ? "text-red-600" : row.dropOff > 20 ? "text-amber-600" : "text-slate-600"
                          )}>
                            {row.dropOff > 0 ? `${row.dropOff}%` : "—"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600 text-right">{row.avgTime}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {stageTableData.map((row, index) => (
                  <div key={index} className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-slate-900">{row.stage}</span>
                      <span className={cn(
                        "text-sm font-medium px-2 py-0.5 rounded",
                        row.dropOff > 30 ? "bg-red-100 text-red-700" : row.dropOff > 20 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
                      )}>
                        {row.dropOff > 0 ? `${row.dropOff}% drop` : "—"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-slate-400">Entered</p>
                        <p className="font-medium text-slate-700">{row.entered.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Exited</p>
                        <p className="font-medium text-slate-700">{row.exited.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Avg Time</p>
                        <p className="font-medium text-slate-700">{row.avgTime}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
