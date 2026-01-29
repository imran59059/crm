"use client"

import { useState } from "react"
import {
  TrendingUp,
  TrendingDown,
  Download,
  ChevronDown,
  ChevronUp,
  Check,
  Bookmark,
  Target,
  User,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Filter,
  X,
  Calendar
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from "recharts"

// Conversion data by source - sorted by conversion rate
const conversionBySource = [
  { source: "Referral", leads: 124, opportunities: 78, conversionRate: 62.9 },
  { source: "LinkedIn", leads: 256, opportunities: 142, conversionRate: 55.5 },
  { source: "Email", leads: 342, opportunities: 168, conversionRate: 49.1 },
  { source: "Website", leads: 489, opportunities: 196, conversionRate: 40.1 },
  { source: "Ads", leads: 678, opportunities: 189, conversionRate: 27.9 },
].sort((a, b) => b.conversionRate - a.conversionRate)

// Conversion data by agent - sorted by conversion rate
const conversionByAgent = [
  { agent: "Sarah Johnson", leads: 245, opportunities: 156, conversionRate: 63.7 },
  { agent: "John Smith", leads: 312, opportunities: 178, conversionRate: 57.1 },
  { agent: "Emily Davis", leads: 198, opportunities: 98, conversionRate: 49.5 },
  { agent: "Mike Chen", leads: 287, opportunities: 134, conversionRate: 46.7 },
  { agent: "Alex Wilson", leads: 256, opportunities: 112, conversionRate: 43.8 },
].sort((a, b) => b.conversionRate - a.conversionRate)

// Trend data over time
const trendData = [
  { period: "Week 1", conversionRate: 35.2 },
  { period: "Week 2", conversionRate: 38.1 },
  { period: "Week 3", conversionRate: 36.8 },
  { period: "Week 4", conversionRate: 41.2 },
  { period: "Week 5", conversionRate: 39.5 },
  { period: "Week 6", conversionRate: 42.8 },
  { period: "Week 7", conversionRate: 44.1 },
  { period: "Week 8", conversionRate: 38.4 },
]

// Detailed table data
const tableData = [
  { source: "Referral", agent: "Sarah Johnson", leads: 45, opportunities: 32, conversionRate: 71.1 },
  { source: "LinkedIn", agent: "Sarah Johnson", leads: 68, opportunities: 42, conversionRate: 61.8 },
  { source: "LinkedIn", agent: "John Smith", leads: 89, opportunities: 52, conversionRate: 58.4 },
  { source: "Email", agent: "John Smith", leads: 112, opportunities: 61, conversionRate: 54.5 },
  { source: "Referral", agent: "Emily Davis", leads: 38, opportunities: 22, conversionRate: 57.9 },
  { source: "Website", agent: "Mike Chen", leads: 156, opportunities: 62, conversionRate: 39.7 },
  { source: "Ads", agent: "Alex Wilson", leads: 198, opportunities: 54, conversionRate: 27.3 },
  { source: "Email", agent: "Emily Davis", leads: 87, opportunities: 38, conversionRate: 43.7 },
  { source: "Website", agent: "Alex Wilson", leads: 134, opportunities: 48, conversionRate: 35.8 },
  { source: "Ads", agent: "Mike Chen", leads: 245, opportunities: 68, conversionRate: 27.8 },
]

const savedViews = ["Default View", "By Source Focus", "Agent Comparison", "Weekly Trend"]
const dateRanges = ["Last 7 Days", "Last 30 Days", "Last 90 Days", "This Quarter", "Custom"]
const sources = ["All Sources", "Email", "LinkedIn", "Website", "Referral", "Ads"]
const agents = ["All Agents", "Sarah Johnson", "John Smith", "Emily Davis", "Mike Chen", "Alex Wilson"]

export function ConversionRatioReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [selectedAgents, setSelectedAgents] = useState<string[]>(["All Agents"])
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  // Calculate overall metrics
  const totalLeads = conversionBySource.reduce((sum, s) => sum + s.leads, 0)
  const totalOpportunities = conversionBySource.reduce((sum, s) => sum + s.opportunities, 0)
  const overallConversion = ((totalOpportunities / totalLeads) * 100).toFixed(1)
  const bestSource = conversionBySource[0]
  const bestAgent = conversionByAgent[0]
  const lowestSegment = conversionBySource[conversionBySource.length - 1]

  // KPI data
  const kpiCards = [
    {
      label: "Overall Conversion",
      value: `${overallConversion}%`,
      change: { value: 4.2, isPositive: true },
      icon: <Target size={20} className="text-blue-600" />,
      bgColor: "bg-blue-50",
      borderColor: "border-blue-100",
    },
    {
      label: "Best Source",
      value: bestSource.source,
      subValue: `${bestSource.conversionRate}%`,
      icon: <TrendingUp size={20} className="text-emerald-600" />,
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-100",
    },
    {
      label: "Best Agent",
      value: bestAgent.agent.split(" ")[0],
      subValue: `${bestAgent.conversionRate}%`,
      icon: <User size={20} className="text-violet-600" />,
      bgColor: "bg-violet-50",
      borderColor: "border-violet-100",
    },
    {
      label: "Lowest Segment",
      value: lowestSegment.source,
      subValue: `${lowestSegment.conversionRate}%`,
      icon: <AlertTriangle size={20} className="text-amber-600" />,
      bgColor: "bg-amber-50",
      borderColor: "border-amber-100",
    },
  ]

  // Insights data
  const insights = [
    {
      type: "success" as const,
      title: "LinkedIn leads convert 1.8x better than Ads",
      description: "Consider reallocating ad budget to LinkedIn campaigns for higher ROI.",
    },
    {
      type: "success" as const,
      title: "Sarah Johnson consistently outperforms team average",
      description: "63.7% conversion rate. Schedule knowledge sharing session with the team.",
    },
    {
      type: "warning" as const,
      title: "Conversion dipped in Week 8 for Email leads",
      description: "Review recent email campaigns and qualification criteria.",
    },
    {
      type: "info" as const,
      title: "LinkedIn leads convert 1.8x better than Ads",
      description: "Consider reallocating ad budget to LinkedIn campaigns for higher ROI.",
    },
  ]

  const getBarColor = (rate: number) => {
    if (rate >= 55) return "#10b981"
    if (rate >= 45) return "#3b82f6"
    if (rate >= 35) return "#f59e0b"
    return "#ef4444"
  }

  const toggleSource = (source: string) => {
    if (source === "All Sources") {
      setSelectedSources(["All Sources"])
    } else {
      const newSources = selectedSources.includes(source)
        ? selectedSources.filter(s => s !== source)
        : [...selectedSources.filter(s => s !== "All Sources"), source]
      setSelectedSources(newSources.length === 0 ? ["All Sources"] : newSources)
    }
  }

  const toggleAgent = (agent: string) => {
    if (agent === "All Agents") {
      setSelectedAgents(["All Agents"])
    } else {
      const newAgents = selectedAgents.includes(agent)
        ? selectedAgents.filter(a => a !== agent)
        : [...selectedAgents.filter(a => a !== "All Agents"), agent]
      setSelectedAgents(newAgents.length === 0 ? ["All Agents"] : newAgents)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
              Conversion Ratio Analytics
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Analyze Lead → Opportunity conversion by source, agent, and time
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                  <Bookmark size={16} />
                  <span className="hidden sm:inline">{currentView}</span>
                  <ChevronDown size={16} />
                </button>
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
            <button className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors">
              <Download size={16} />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors">
                <Calendar size={16} />
                {dateRange}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {dateRanges.map((range) => (
                <DropdownMenuItem
                  key={range}
                  onClick={() => setDateRange(range)}
                  className="cursor-pointer"
                >
                  {range === dateRange && <Check size={16} className="mr-2" />}
                  {range !== dateRange && <span className="mr-6" />}
                  {range}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Lead Source Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors">
                Source: {selectedSources.includes("All Sources") ? "All" : `${selectedSources.length} selected`}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {sources.map((source) => (
                <DropdownMenuItem
                  key={source}
                  onClick={(e) => {
                    e.preventDefault()
                    toggleSource(source)
                  }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 mr-2 border rounded flex items-center justify-center",
                    selectedSources.includes(source) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                  )}>
                    {selectedSources.includes(source) && <Check size={12} className="text-white" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Agent Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors">
                Agent: {selectedAgents.includes("All Agents") ? "All" : `${selectedAgents.length} selected`}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {agents.map((agent) => (
                <DropdownMenuItem
                  key={agent}
                  onClick={(e) => {
                    e.preventDefault()
                    toggleAgent(agent)
                  }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 mr-2 border rounded flex items-center justify-center",
                    selectedAgents.includes(agent) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                  )}>
                    {selectedAgents.includes(agent) && <Check size={12} className="text-white" />}
                  </div>
                  {agent}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Clear Filters */}
          {(!selectedSources.includes("All Sources") || !selectedAgents.includes("All Agents") || dateRange !== "Last 30 Days") && (
            <button
              onClick={() => {
                setDateRange("Last 30 Days")
                setSelectedSources(["All Sources"])
                setSelectedAgents(["All Agents"])
              }}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Mobile Filter Button */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3">
        <button
          onClick={() => setMobileFiltersOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg w-full justify-center"
        >
          <Filter size={16} />
          Filters
          {(!selectedSources.includes("All Sources") || !selectedAgents.includes("All Agents")) && (
            <span className="w-2 h-2 bg-blue-600 rounded-full" />
          )}
        </button>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)}>
                <X size={24} className="text-slate-500" />
              </button>
            </div>

            {/* Date Range */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Date Range</label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                {dateRanges.map((range) => (
                  <option key={range} value={range}>{range}</option>
                ))}
              </select>
            </div>

            {/* Sources */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Lead Sources</label>
              <div className="space-y-2">
                {sources.map((source) => (
                  <label key={source} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedSources.includes(source)}
                      onChange={() => toggleSource(source)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600"
                    />
                    <span className="text-sm text-slate-700">{source}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Agents */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Sales Agents</label>
              <div className="space-y-2">
                {agents.map((agent) => (
                  <label key={agent} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedAgents.includes(agent)}
                      onChange={() => toggleAgent(agent)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600"
                    />
                    <span className="text-sm text-slate-700">{agent}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full py-3 bg-slate-900 text-white font-medium rounded-lg"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((kpi, index) => (
            <div
              key={index}
              className={cn(
                "p-4 rounded-xl border",
                kpi.bgColor,
                kpi.borderColor
              )}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">
                    {kpi.label}
                  </p>
                  <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
                  {kpi.subValue && (
                    <p className="text-sm font-semibold text-slate-600 mt-0.5">{kpi.subValue}</p>
                  )}
                  {kpi.change && (
                    <div className={cn(
                      "flex items-center gap-1 mt-1 text-xs font-medium",
                      kpi.change.isPositive ? "text-emerald-600" : "text-red-600"
                    )}>
                      {kpi.change.isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {kpi.change.value}% vs last period
                    </div>
                  )}
                </div>
                <div className="p-2 rounded-lg bg-white/80">
                  {kpi.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Primary Chart: Conversion by Source */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Conversion by Source</h3>
          <p className="text-sm text-slate-500 mb-6">Lead → Opportunity conversion percentage by lead source</p>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conversionBySource} layout="vertical" margin={{ left: 20, right: 40 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={{ stroke: "#e2e8f0" }}
                />
                <YAxis
                  type="category"
                  dataKey="source"
                  tick={{ fontSize: 12, fill: "#334155" }}
                  axisLine={false}
                  tickLine={false}
                  width={80}
                />
                <Tooltip
                  formatter={(value: number) => [`${value}%`, "Conversion Rate"]}
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Bar dataKey="conversionRate" radius={[0, 4, 4, 0]} maxBarSize={32}>
                  {conversionBySource.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(entry.conversionRate)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Secondary Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Conversion by Agent (Horizontal Bar) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-1">Conversion by Agent</h3>
            <p className="text-sm text-slate-500 mb-6">Individual agent conversion performance</p>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={conversionByAgent} layout="vertical" margin={{ left: 10, right: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="agent"
                    tick={{ fontSize: 11, fill: "#334155" }}
                    axisLine={false}
                    tickLine={false}
                    width={90}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value}%`, "Conversion Rate"]}
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Bar dataKey="conversionRate" radius={[0, 4, 4, 0]} maxBarSize={28}>
                    {conversionByAgent.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getBarColor(entry.conversionRate)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Conversion Trend Over Time (Line Chart) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-1">Conversion Trend</h3>
            <p className="text-sm text-slate-500 mb-6">Weekly conversion rate trend</p>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ left: 0, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="period"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                  />
                  <YAxis
                    domain={[30, 50]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value}%`, "Conversion Rate"]}
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="conversionRate"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ fill: "#3b82f6", strokeWidth: 0, r: 4 }}
                    activeDot={{ r: 6, fill: "#3b82f6" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Insights Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Performance Insights</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {insights.map((insight, index) => (
              <div
                key={index}
                className={cn(
                  "p-4 rounded-lg border",
                  insight.type === "success" && "bg-emerald-50 border-emerald-100",
                  insight.type === "warning" && "bg-amber-50 border-amber-100",
                  insight.type === "info" && "bg-blue-50 border-blue-100"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "p-1.5 rounded-full",
                    insight.type === "success" && "bg-emerald-100",
                    insight.type === "warning" && "bg-amber-100",
                    insight.type === "info" && "bg-blue-100"
                  )}>
                    {insight.type === "success" && <CheckCircle2 size={16} className="text-emerald-600" />}
                    {insight.type === "warning" && <AlertTriangle size={16} className="text-amber-600" />}
                    {insight.type === "info" && <Lightbulb size={16} className="text-blue-600" />}
                  </div>
                  <div>
                    <p className={cn(
                      "text-sm font-semibold",
                      insight.type === "success" && "text-emerald-800",
                      insight.type === "warning" && "text-amber-800",
                      insight.type === "info" && "text-blue-800"
                    )}>
                      {insight.title}
                    </p>
                    <p className={cn(
                      "text-xs mt-1",
                      insight.type === "success" && "text-emerald-700",
                      insight.type === "warning" && "text-amber-700",
                      insight.type === "info" && "text-blue-700"
                    )}>
                      {insight.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Collapsible Data Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full flex items-center justify-between p-4 sm:p-6 hover:bg-slate-50 transition-colors"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 text-left">Detailed Performance Data</h3>
              <p className="text-sm text-slate-500 text-left">View conversion breakdown by source and agent</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>{tableData.length} records</span>
              {tableExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200 overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Source</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Agent</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Leads</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Opportunities</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Conversion %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tableData.map((row, index) => (
                    <tr key={index} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm text-slate-900">{row.source}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{row.agent}</td>
                      <td className="px-4 py-3 text-sm text-slate-700 text-right">{row.leads.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-slate-700 text-right">{row.opportunities.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={cn(
                          "text-sm font-semibold",
                          row.conversionRate >= 55 ? "text-emerald-600" :
                            row.conversionRate >= 45 ? "text-blue-600" :
                              row.conversionRate >= 35 ? "text-amber-600" : "text-red-600"
                        )}>
                          {row.conversionRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
