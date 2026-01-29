"use client"

import { useState } from "react"
import {
  TrendingUp,
  TrendingDown,
  Users,
  UserPlus,
  CheckCircle2,
  XCircle,
  Activity,
  Calendar,
  ChevronDown,
  Download,
  Bookmark,
  Check,
  Filter,
  X,
  Lightbulb,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Lead volume data
const volumeData = {
  today: 47,
  todayChange: 12.5,
  week: 312,
  weekChange: 8.2,
  month: 1284,
  monthChange: -3.1,
}

// Lead inflow trend data (hourly for today, daily for week/month)
const inflowTrendData = [
  { period: "8 AM", leads: 5 },
  { period: "9 AM", leads: 8 },
  { period: "10 AM", leads: 12 },
  { period: "11 AM", leads: 9 },
  { period: "12 PM", leads: 6 },
  { period: "1 PM", leads: 7 },
  { period: "2 PM", leads: 11 },
  { period: "3 PM", leads: 14 },
  { period: "4 PM", leads: 10 },
  { period: "5 PM", leads: 8 },
]

// Open vs Closed status
const statusOverview = {
  open: {
    total: 856,
    breakdown: [
      { status: "New", count: 234, color: "bg-blue-500" },
      { status: "Contacted", count: 412, color: "bg-indigo-500" },
      { status: "Qualified", count: 210, color: "bg-purple-500" },
    ],
  },
  closed: {
    total: 428,
    breakdown: [
      { status: "Converted", count: 312, color: "bg-emerald-500" },
      { status: "Disqualified", count: 116, color: "bg-slate-400" },
    ],
  },
}

// Open leads breakdown by status
const openLeadsBreakdown = [
  { status: "New", count: 234, percent: 27.3 },
  { status: "Contacted", count: 412, percent: 48.1 },
  { status: "Qualified", count: 210, percent: 24.5 },
]

// Operational insights
const insights = [
  {
    type: "positive",
    title: "Lead inflow up 22%",
    description: "Lead inflow is 22% higher than last week's average.",
  },
  {
    type: "info",
    title: "Contacted stage concentration",
    description: "48% of open leads are in Contacted stage - consider follow-up actions.",
  },
  {
    type: "positive",
    title: "Mid-week campaign success",
    description: "Closed leads increased 35% after Wednesday's email campaign.",
  },
]

const savedViews = ["Default View", "Today Focus", "Weekly Summary", "Pipeline Health"]
const leadSources = ["All Sources", "Website", "LinkedIn", "Referral", "Email Campaign", "Trade Show"]
const campaigns = ["All Campaigns", "Q1 Outreach", "Product Launch", "Webinar Series", "Newsletter"]

export function OperationalDashboard() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Today")
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [selectedCampaign, setSelectedCampaign] = useState("All Campaigns")
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const toggleSource = (source: string) => {
    if (source === "All Sources") {
      setSelectedSources(["All Sources"])
    } else {
      const newSources = selectedSources.filter((s) => s !== "All Sources")
      if (newSources.includes(source)) {
        const filtered = newSources.filter((s) => s !== source)
        setSelectedSources(filtered.length === 0 ? ["All Sources"] : filtered)
      } else {
        setSelectedSources([...newSources, source])
      }
    }
  }

  const maxInflow = Math.max(...inflowTrendData.map((d) => d.leads))
  const totalOpenClosed = statusOverview.open.total + statusOverview.closed.total
  const openPercent = ((statusOverview.open.total / totalOpenClosed) * 100).toFixed(1)
  const closedPercent = ((statusOverview.closed.total / totalOpenClosed) * 100).toFixed(1)

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">Operational Dashboard</h1>
            <p className="text-sm text-slate-500 mt-1">Real-time snapshot of lead inflow and pipeline status</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 bg-transparent">
                  <Bookmark size={16} />
                  <span className="hidden sm:inline">{currentView}</span>
                  <ChevronDown size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {savedViews.map((view) => (
                  <DropdownMenuItem
                    key={view}
                    onClick={() => setCurrentView(view)}
                    className="cursor-pointer"
                  >
                    {view === currentView && <Check size={16} className="mr-2" />}
                    {view !== currentView && <span className="mr-6" />}
                    {view}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Export Button */}
            <Button variant="outline" className="gap-2 bg-transparent">
              <Download size={16} />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Sticky Filter Bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        {/* Desktop Filters */}
        <div className="hidden md:flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <Calendar size={14} />
                {dateRange}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {["Today", "This Week", "This Month", "Custom"].map((range) => (
                <DropdownMenuItem key={range} onClick={() => setDateRange(range)} className="cursor-pointer">
                  {range === dateRange && <Check size={14} className="mr-2" />}
                  {range !== dateRange && <span className="mr-5" />}
                  {range}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Lead Source Multi-Select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <Users size={14} />
                {selectedSources.includes("All Sources")
                  ? "All Sources"
                  : `${selectedSources.length} Sources`}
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
                  <div
                    className={cn(
                      "w-4 h-4 rounded border mr-2 flex items-center justify-center",
                      selectedSources.includes(source)
                        ? "bg-slate-900 border-slate-900"
                        : "border-slate-300"
                    )}
                  >
                    {selectedSources.includes(source) && <Check size={12} className="text-white" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Campaign */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <Activity size={14} />
                {selectedCampaign}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {campaigns.map((campaign) => (
                <DropdownMenuItem
                  key={campaign}
                  onClick={() => setSelectedCampaign(campaign)}
                  className="cursor-pointer"
                >
                  {campaign === selectedCampaign && <Check size={14} className="mr-2" />}
                  {campaign !== selectedCampaign && <span className="mr-5" />}
                  {campaign}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Filter Button */}
        <div className="md:hidden">
          <Button variant="outline" size="sm" onClick={() => setMobileFiltersOpen(true)} className="gap-2">
            <Filter size={14} />
            Filters
            {!selectedSources.includes("All Sources") && (
              <span className="bg-slate-900 text-white text-xs px-1.5 py-0.5 rounded-full">
                {selectedSources.length}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-slate-900">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)}>
                <X size={24} className="text-slate-500" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Date Range */}
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Date Range</label>
                <div className="flex flex-wrap gap-2">
                  {["Today", "This Week", "This Month", "Custom"].map((range) => (
                    <button
                      key={range}
                      onClick={() => setDateRange(range)}
                      className={cn(
                        "px-3 py-2 text-sm rounded-lg border transition-colors",
                        dateRange === range
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      )}
                    >
                      {range}
                    </button>
                  ))}
                </div>
              </div>

              {/* Lead Sources */}
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Lead Sources</label>
                <div className="flex flex-wrap gap-2">
                  {leadSources.map((source) => (
                    <button
                      key={source}
                      onClick={() => toggleSource(source)}
                      className={cn(
                        "px-3 py-2 text-sm rounded-lg border transition-colors",
                        selectedSources.includes(source)
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      )}
                    >
                      {source}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campaign */}
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Campaign</label>
                <div className="flex flex-wrap gap-2">
                  {campaigns.map((campaign) => (
                    <button
                      key={campaign}
                      onClick={() => setSelectedCampaign(campaign)}
                      className={cn(
                        "px-3 py-2 text-sm rounded-lg border transition-colors",
                        selectedCampaign === campaign
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      )}
                    >
                      {campaign}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full mt-6 bg-slate-900 hover:bg-slate-800"
            >
              Apply Filters
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* Lead Volume Snapshot KPI Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Leads Today */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-slate-500">Leads Today</span>
              <div className="p-2 bg-blue-50 rounded-lg">
                <UserPlus size={18} className="text-blue-600" />
              </div>
            </div>
            <p className="text-4xl font-bold text-slate-900 mb-2">{volumeData.today}</p>
            <div className="flex items-center gap-1">
              {volumeData.todayChange >= 0 ? (
                <TrendingUp size={14} className="text-emerald-500" />
              ) : (
                <TrendingDown size={14} className="text-red-500" />
              )}
              <span
                className={cn(
                  "text-sm font-medium",
                  volumeData.todayChange >= 0 ? "text-emerald-600" : "text-red-600"
                )}
              >
                {volumeData.todayChange >= 0 ? "+" : ""}
                {volumeData.todayChange}%
              </span>
              <span className="text-sm text-slate-400">vs yesterday</span>
            </div>
          </div>

          {/* Leads This Week */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-slate-500">Leads This Week</span>
              <div className="p-2 bg-indigo-50 rounded-lg">
                <Users size={18} className="text-indigo-600" />
              </div>
            </div>
            <p className="text-4xl font-bold text-slate-900 mb-2">{volumeData.week}</p>
            <div className="flex items-center gap-1">
              {volumeData.weekChange >= 0 ? (
                <TrendingUp size={14} className="text-emerald-500" />
              ) : (
                <TrendingDown size={14} className="text-red-500" />
              )}
              <span
                className={cn(
                  "text-sm font-medium",
                  volumeData.weekChange >= 0 ? "text-emerald-600" : "text-red-600"
                )}
              >
                {volumeData.weekChange >= 0 ? "+" : ""}
                {volumeData.weekChange}%
              </span>
              <span className="text-sm text-slate-400">vs last week</span>
            </div>
          </div>

          {/* Leads This Month */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-slate-500">Leads This Month</span>
              <div className="p-2 bg-purple-50 rounded-lg">
                <Calendar size={18} className="text-purple-600" />
              </div>
            </div>
            <p className="text-4xl font-bold text-slate-900 mb-2">{volumeData.month.toLocaleString()}</p>
            <div className="flex items-center gap-1">
              {volumeData.monthChange >= 0 ? (
                <TrendingUp size={14} className="text-emerald-500" />
              ) : (
                <TrendingDown size={14} className="text-red-500" />
              )}
              <span
                className={cn(
                  "text-sm font-medium",
                  volumeData.monthChange >= 0 ? "text-emerald-600" : "text-red-600"
                )}
              >
                {volumeData.monthChange >= 0 ? "+" : ""}
                {volumeData.monthChange}%
              </span>
              <span className="text-sm text-slate-400">vs last month</span>
            </div>
          </div>
        </div>

        {/* Primary Visualization: Lead Inflow Trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Lead Inflow Trend</h3>
              <p className="text-sm text-slate-500">Incoming leads over time</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-xs text-slate-500">Leads</span>
              </div>
            </div>
          </div>

          {/* Area Chart */}
          <div className="h-64 relative">
            <svg className="w-full h-full" viewBox="0 0 800 250" preserveAspectRatio="none">
              {/* Grid lines */}
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={i}
                  x1="0"
                  y1={i * 50 + 25}
                  x2="800"
                  y2={i * 50 + 25}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
              ))}

              {/* Area fill */}
              <path
                d={`M 0 225 ${inflowTrendData
                  .map((d, i) => {
                    const x = (i / (inflowTrendData.length - 1)) * 800
                    const y = 225 - (d.leads / maxInflow) * 180
                    return `L ${x} ${y}`
                  })
                  .join(" ")} L 800 225 Z`}
                fill="url(#areaGradient)"
              />

              {/* Line */}
              <path
                d={`M ${inflowTrendData
                  .map((d, i) => {
                    const x = (i / (inflowTrendData.length - 1)) * 800
                    const y = 225 - (d.leads / maxInflow) * 180
                    return `${i === 0 ? "" : "L "}${x} ${y}`
                  })
                  .join(" ")}`}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {inflowTrendData.map((d, i) => {
                const x = (i / (inflowTrendData.length - 1)) * 800
                const y = 225 - (d.leads / maxInflow) * 180
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="5"
                    fill="white"
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />
                )
              })}

              <defs>
                <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
                </linearGradient>
              </defs>
            </svg>

            {/* X-axis labels */}
            <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
              {inflowTrendData.map((d, i) => (
                <span key={i} className="text-xs text-slate-400">
                  {d.period}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Status Overview Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Open vs Closed Overview */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Open vs Closed Leads</h3>

            {/* Summary Tiles */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <p className="text-sm font-medium text-blue-600 mb-1">Open Leads</p>
                <p className="text-3xl font-bold text-blue-900">{statusOverview.open.total}</p>
                <p className="text-sm text-blue-500">{openPercent}%</p>
              </div>
              <div className="bg-emerald-50 rounded-lg p-4">
                <p className="text-sm font-medium text-emerald-600 mb-1">Closed Leads</p>
                <p className="text-3xl font-bold text-emerald-900">{statusOverview.closed.total}</p>
                <p className="text-sm text-emerald-500">{closedPercent}%</p>
              </div>
            </div>

            {/* Horizontal Stacked Bar */}
            <div className="h-8 rounded-lg overflow-hidden flex">
              <div
                className="bg-blue-500 h-full flex items-center justify-center transition-all"
                style={{ width: `${openPercent}%` }}
              >
                <span className="text-white text-xs font-medium">Open</span>
              </div>
              <div
                className="bg-emerald-500 h-full flex items-center justify-center transition-all"
                style={{ width: `${closedPercent}%` }}
              >
                <span className="text-white text-xs font-medium">Closed</span>
              </div>
            </div>

            {/* Legend */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="text-sm">
                <p className="text-slate-500 mb-1">Open includes:</p>
                <div className="space-y-1">
                  {statusOverview.open.breakdown.map((item) => (
                    <div key={item.status} className="flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", item.color)} />
                      <span className="text-slate-600">{item.status}</span>
                      <span className="text-slate-900 font-medium">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-sm">
                <p className="text-slate-500 mb-1">Closed includes:</p>
                <div className="space-y-1">
                  {statusOverview.closed.breakdown.map((item) => (
                    <div key={item.status} className="flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", item.color)} />
                      <span className="text-slate-600">{item.status}</span>
                      <span className="text-slate-900 font-medium">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Open Leads Breakdown */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Open Leads by Status</h3>
            <p className="text-sm text-slate-500 mb-6">Where active workload is concentrated</p>

            <div className="space-y-4">
              {openLeadsBreakdown.map((item) => (
                <div key={item.status}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-700">{item.status}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">{item.count} leads</span>
                      <span className="text-sm font-semibold text-slate-900">{item.percent}%</span>
                    </div>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        item.status === "New"
                          ? "bg-blue-500"
                          : item.status === "Contacted"
                            ? "bg-indigo-500"
                            : "bg-purple-500"
                      )}
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Stats */}
            <div className="mt-6 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Total Open Leads</span>
                <span className="font-semibold text-slate-900">{statusOverview.open.total}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Operational Insights Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb size={18} className="text-amber-500" />
            <h3 className="text-base font-semibold text-slate-900">Operational Insights</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {insights.map((insight, index) => (
              <div
                key={index}
                className={cn(
                  "rounded-lg p-4 border",
                  insight.type === "positive"
                    ? "bg-emerald-50 border-emerald-200"
                    : insight.type === "warning"
                      ? "bg-amber-50 border-amber-200"
                      : "bg-blue-50 border-blue-200"
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "p-1.5 rounded-lg",
                      insight.type === "positive"
                        ? "bg-emerald-100"
                        : insight.type === "warning"
                          ? "bg-amber-100"
                          : "bg-blue-100"
                    )}
                  >
                    {insight.type === "positive" ? (
                      <ArrowUpRight
                        size={14}
                        className="text-emerald-600"
                      />
                    ) : insight.type === "warning" ? (
                      <AlertTriangle size={14} className="text-amber-600" />
                    ) : (
                      <Lightbulb size={14} className="text-blue-600" />
                    )}
                  </div>
                  <div>
                    <p
                      className={cn(
                        "text-sm font-semibold",
                        insight.type === "positive"
                          ? "text-emerald-800"
                          : insight.type === "warning"
                            ? "text-amber-800"
                            : "text-blue-800"
                      )}
                    >
                      {insight.title}
                    </p>
                    <p
                      className={cn(
                        "text-sm mt-1",
                        insight.type === "positive"
                          ? "text-emerald-600"
                          : insight.type === "warning"
                            ? "text-amber-600"
                            : "text-blue-600"
                      )}
                    >
                      {insight.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
