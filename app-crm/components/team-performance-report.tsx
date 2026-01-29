"use client"

import { useState } from "react"
import {
  Users,
  Clock,
  Target,
  TrendingUp,
  TrendingDown,
  Download,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Check,
  X,
  Filter,
  Award,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  Cell,
  ReferenceLine,
} from "recharts"

// Agent performance data
const agentData = [
  {
    id: 1,
    name: "Sarah Johnson",
    team: "Enterprise",
    leadsAssigned: 156,
    avgResponseTime: 1.2,
    conversionRate: 32.5,
    closureRate: 78.4,
    slaCompliance: 96,
  },
  {
    id: 2,
    name: "Michael Chen",
    team: "SMB",
    leadsAssigned: 198,
    avgResponseTime: 1.8,
    conversionRate: 28.3,
    closureRate: 72.1,
    slaCompliance: 89,
  },
  {
    id: 3,
    name: "Emily Davis",
    team: "Enterprise",
    leadsAssigned: 134,
    avgResponseTime: 0.9,
    conversionRate: 35.8,
    closureRate: 82.3,
    slaCompliance: 98,
  },
  {
    id: 4,
    name: "James Wilson",
    team: "Mid-Market",
    leadsAssigned: 167,
    avgResponseTime: 2.4,
    conversionRate: 24.6,
    closureRate: 68.9,
    slaCompliance: 82,
  },
  {
    id: 5,
    name: "Amanda Lopez",
    team: "SMB",
    leadsAssigned: 212,
    avgResponseTime: 3.1,
    conversionRate: 21.2,
    closureRate: 64.5,
    slaCompliance: 74,
  },
  {
    id: 6,
    name: "David Park",
    team: "Mid-Market",
    leadsAssigned: 145,
    avgResponseTime: 1.5,
    conversionRate: 29.7,
    closureRate: 75.8,
    slaCompliance: 91,
  },
]

// Performance trend data
const trendData = [
  { week: "Week 1", teamAvg: 26.2, topPerformer: 34.1, lowPerformer: 19.8 },
  { week: "Week 2", teamAvg: 27.1, topPerformer: 35.2, lowPerformer: 20.4 },
  { week: "Week 3", teamAvg: 28.4, topPerformer: 36.8, lowPerformer: 21.1 },
  { week: "Week 4", teamAvg: 27.8, topPerformer: 35.9, lowPerformer: 20.8 },
  { week: "Week 5", teamAvg: 29.2, topPerformer: 37.4, lowPerformer: 22.3 },
  { week: "Week 6", teamAvg: 28.9, topPerformer: 36.5, lowPerformer: 21.9 },
]

// Prepare chart data
const leadsHandledData = [...agentData]
  .sort((a, b) => b.leadsAssigned - a.leadsAssigned)
  .map((agent) => ({
    name: agent.name.split(" ")[0],
    fullName: agent.name,
    leads: agent.leadsAssigned,
  }))

const responseTimeData = agentData.map((agent) => ({
  name: agent.name.split(" ")[0],
  fullName: agent.name,
  responseTime: agent.avgResponseTime,
  sla: 2.0,
  meetsSLA: agent.avgResponseTime <= 2.0,
}))

const conversionClosureData = agentData.map((agent) => ({
  name: agent.name.split(" ")[0],
  fullName: agent.name,
  conversion: agent.conversionRate,
  closure: agent.closureRate,
}))

const savedViews = ["Default View", "By Team", "Top Performers", "Needs Coaching"]
const dateRangeOptions = ["Last 7 Days", "Last 30 Days", "Last 90 Days", "This Quarter", "Custom"]
const teamOptions = ["All Teams", "Enterprise", "Mid-Market", "SMB"]
const agentOptions = ["All Agents", ...agentData.map((a) => a.name)]
const sourceOptions = ["All Sources", "Website", "LinkedIn", "Referral", "Events"]

// Calculate KPIs
const totalLeads = agentData.reduce((sum, a) => sum + a.leadsAssigned, 0)
const avgResponseTime = (agentData.reduce((sum, a) => sum + a.avgResponseTime, 0) / agentData.length).toFixed(1)
const overallConversion = (agentData.reduce((sum, a) => sum + a.conversionRate, 0) / agentData.length).toFixed(1)
const overallClosure = (agentData.reduce((sum, a) => sum + a.closureRate, 0) / agentData.length).toFixed(1)

export function TeamPerformanceReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [selectedTeams, setSelectedTeams] = useState<string[]>(["All Teams"])
  const [selectedAgents, setSelectedAgents] = useState<string[]>(["All Agents"])
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const toggleTeam = (team: string) => {
    if (team === "All Teams") {
      setSelectedTeams(["All Teams"])
    } else {
      const newTeams = selectedTeams.includes(team)
        ? selectedTeams.filter((t) => t !== team)
        : [...selectedTeams.filter((t) => t !== "All Teams"), team]
      setSelectedTeams(newTeams.length === 0 ? ["All Teams"] : newTeams)
    }
  }

  const toggleAgent = (agent: string) => {
    if (agent === "All Agents") {
      setSelectedAgents(["All Agents"])
    } else {
      const newAgents = selectedAgents.includes(agent)
        ? selectedAgents.filter((a) => a !== agent)
        : [...selectedAgents.filter((a) => a !== "All Agents"), agent]
      setSelectedAgents(newAgents.length === 0 ? ["All Agents"] : newAgents)
    }
  }

  const toggleSource = (source: string) => {
    if (source === "All Sources") {
      setSelectedSources(["All Sources"])
    } else {
      const newSources = selectedSources.includes(source)
        ? selectedSources.filter((s) => s !== source)
        : [...selectedSources.filter((s) => s !== "All Sources"), source]
      setSelectedSources(newSources.length === 0 ? ["All Sources"] : newSources)
    }
  }

  const kpiCards = [
    {
      label: "Total Leads Handled",
      value: totalLeads.toLocaleString(),
      change: 12.4,
      isPositive: true,
      icon: Users,
    },
    {
      label: "Avg First Response Time",
      value: `${avgResponseTime}h`,
      subtitle: "SLA: 2h",
      change: -8.2,
      isPositive: true,
      icon: Clock,
    },
    {
      label: "Overall Conversion Rate",
      value: `${overallConversion}%`,
      change: 3.6,
      isPositive: true,
      icon: Target,
    },
    {
      label: "Overall Closure Rate",
      value: `${overallClosure}%`,
      change: 2.1,
      isPositive: true,
      icon: Award,
    },
  ]

  interface Insight {
    type: "success" | "coaching" | "trend"
    title: string
    description: string
  }

  const insights: Insight[] = [
    {
      type: "success",
      title: "Emily Davis leads in efficiency",
      description:
        "Fastest response time (0.9h) and highest conversion rate (35.8%). Great candidate for mentoring.",
    },
    {
      type: "coaching",
      title: "Amanda Lopez handles high volume",
      description:
        "Highest lead volume (212) but lower conversion (21.2%). May benefit from quality-focused coaching.",
    },
    {
      type: "trend",
      title: "Team conversion improving",
      description:
        "Overall conversion rate increased 3.6% this period. Mid-month coaching session showed positive impact.",
    },
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
              Team / Agent Performance
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Analyze lead handling efficiency, response time, and conversion by agent
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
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
                    className={cn("cursor-pointer", view === currentView && "bg-slate-100 font-medium")}
                  >
                    {view === currentView && <Check size={16} className="mr-2" />}
                    {view !== currentView && <span className="mr-6" />}
                    {view}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Export Button */}
            <button className="flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800">
              <Download size={16} />
              <span className="hidden sm:inline">Export</span>
            </button>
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
              <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                {dateRange}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {dateRangeOptions.map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => setDateRange(option)}
                  className={cn("cursor-pointer", option === dateRange && "bg-slate-100")}
                >
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Team Multi-Select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                Team: {selectedTeams.includes("All Teams") ? "All" : selectedTeams.length}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {teamOptions.map((team) => (
                <DropdownMenuItem
                  key={team}
                  onClick={(e) => {
                    e.preventDefault()
                    toggleTeam(team)
                  }}
                  className="cursor-pointer"
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded border mr-2 flex items-center justify-center",
                      selectedTeams.includes(team) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                    )}
                  >
                    {selectedTeams.includes(team) && <Check size={12} className="text-white" />}
                  </div>
                  {team}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Agent Multi-Select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                Agent: {selectedAgents.includes("All Agents") ? "All" : selectedAgents.length}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 max-h-64 overflow-y-auto">
              {agentOptions.map((agent) => (
                <DropdownMenuItem
                  key={agent}
                  onClick={(e) => {
                    e.preventDefault()
                    toggleAgent(agent)
                  }}
                  className="cursor-pointer"
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded border mr-2 flex items-center justify-center",
                      selectedAgents.includes(agent) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                    )}
                  >
                    {selectedAgents.includes(agent) && <Check size={12} className="text-white" />}
                  </div>
                  {agent}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Source (Optional) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                Source: {selectedSources.includes("All Sources") ? "All" : selectedSources.length}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {sourceOptions.map((source) => (
                <DropdownMenuItem
                  key={source}
                  onClick={(e) => {
                    e.preventDefault()
                    toggleSource(source)
                  }}
                  className="cursor-pointer"
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded border mr-2 flex items-center justify-center",
                      selectedSources.includes(source) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                    )}
                  >
                    {selectedSources.includes(source) && <Check size={12} className="text-white" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Filter Button */}
        <div className="md:hidden">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <Filter size={16} />
            Filters
            <span className="ml-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
              {[dateRange, selectedTeams, selectedAgents, selectedSources].flat().filter((f) => !f.includes("All")).length || "All"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-1 hover:bg-slate-100 rounded">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Date Range */}
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Date Range</label>
                <div className="flex flex-wrap gap-2">
                  {dateRangeOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => setDateRange(option)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        dateRange === option
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white text-slate-700 border-slate-200"
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {/* Teams */}
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Team</label>
                <div className="flex flex-wrap gap-2">
                  {teamOptions.map((team) => (
                    <button
                      key={team}
                      onClick={() => toggleTeam(team)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedTeams.includes(team)
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white text-slate-700 border-slate-200"
                      )}
                    >
                      {team}
                    </button>
                  ))}
                </div>
              </div>

              {/* Agents */}
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-2">Agent</label>
                <div className="flex flex-wrap gap-2">
                  {agentOptions.map((agent) => (
                    <button
                      key={agent}
                      onClick={() => toggleAgent(agent)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedAgents.includes(agent)
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white text-slate-700 border-slate-200"
                      )}
                    >
                      {agent.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full mt-6 bg-slate-900 text-white py-3 rounded-lg font-medium"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="px-4 sm:px-6 py-6 space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card, index) => {
            const Icon = card.icon
            return (
              <div
                key={index}
                className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{card.label}</p>
                    <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{card.value}</p>
                    {card.subtitle && <p className="text-xs text-slate-400 mt-0.5">{card.subtitle}</p>}
                  </div>
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <Icon size={20} className="text-slate-600" />
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-3">
                  {card.isPositive ? (
                    <TrendingUp size={14} className="text-emerald-500" />
                  ) : (
                    <TrendingDown size={14} className="text-red-500" />
                  )}
                  <span
                    className={cn("text-sm font-medium", card.isPositive ? "text-emerald-600" : "text-red-600")}
                  >
                    {card.change > 0 ? "+" : ""}
                    {card.change}%
                  </span>
                  <span className="text-xs text-slate-400">vs last period</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Primary Visualization: Leads Handled by Agent */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Leads Handled by Agent</h3>
              <p className="text-sm text-slate-500 mt-0.5">Workload distribution across the team</p>
            </div>
          </div>

          <div className="h-64 sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadsHandledData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={true} vertical={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  width={70}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                  }}
                  formatter={(value: any, _name: string, props: any) => [
                    `${value} leads`,
                    props.payload.fullName,
                  ]}
                />
                <Bar dataKey="leads" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Secondary Visualizations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Response Time vs SLA */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Response Time vs SLA</h3>
                <p className="text-sm text-slate-500 mt-0.5">SLA benchmark: 2 hours</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <div className="w-8 h-0.5 bg-red-400" />
                <span className="text-slate-500">SLA Target</span>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={responseTimeData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={true} vertical={false} />
                  <XAxis
                    type="number"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 4]}
                    tickFormatter={(value) => `${value}h`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={70}
                  />
                  <ReferenceLine x={2} stroke="#f87171" strokeDasharray="5 5" strokeWidth={2} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                    }}
                    formatter={(value: any) => [`${value}h`, "Response Time"]}
                  />
                  <Bar dataKey="responseTime" radius={[0, 4, 4, 0]}>
                    {responseTimeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.meetsSLA ? "#10b981" : "#f59e0b"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-emerald-500" />
                <span>Meets SLA</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-amber-500" />
                <span>Exceeds SLA</span>
              </div>
            </div>
          </div>

          {/* Conversion & Closure Rates */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Conversion & Closure Rates</h3>
                <p className="text-sm text-slate-500 mt-0.5">Performance comparison by agent</p>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={conversionClosureData} margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                    }}
                    formatter={(value: any) => [`${value}%`]}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="conversion" name="Conversion Rate" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="closure" name="Closure Rate" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Performance Trend + Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Performance Trend Over Time */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Performance Trend Over Time</h3>
                <p className="text-sm text-slate-500 mt-0.5">Conversion rate comparison</p>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ left: 0, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                    }}
                    formatter={(value: any) => [`${value}%`]}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Line
                    type="monotone"
                    dataKey="teamAvg"
                    name="Team Average"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "#3b82f6" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="topPerformer"
                    name="Top Performer"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "#10b981" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="lowPerformer"
                    name="Needs Coaching"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 4, fill: "#f59e0b" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Performance Insights Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Performance Insights</h3>

            <div className="space-y-4">
              {insights.map((insight, index) => (
                <div
                  key={index}
                  className={cn(
                    "p-4 rounded-lg border-l-4",
                    insight.type === "success" && "bg-emerald-50 border-emerald-500",
                    insight.type === "coaching" && "bg-amber-50 border-amber-500",
                    insight.type === "trend" && "bg-blue-50 border-blue-500"
                  )}
                >
                  <h4
                    className={cn(
                      "text-sm font-semibold",
                      insight.type === "success" && "text-emerald-800",
                      insight.type === "coaching" && "text-amber-800",
                      insight.type === "trend" && "text-blue-800"
                    )}
                  >
                    {insight.title}
                  </h4>
                  <p
                    className={cn(
                      "text-xs mt-1",
                      insight.type === "success" && "text-emerald-700",
                      insight.type === "coaching" && "text-amber-700",
                      insight.type === "trend" && "text-blue-700"
                    )}
                  >
                    {insight.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Collapsible Agent Performance Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full flex items-center justify-between p-4 sm:p-5 hover:bg-slate-50 transition-colors"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 text-left">
                Detailed Agent Metrics
              </h3>
              <p className="text-sm text-slate-500 mt-0.5 text-left">
                {agentData.length} agents
              </p>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <span className="text-sm">{tableExpanded ? "Collapse" : "Expand"}</span>
              {tableExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200 overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Agent Name
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Leads Assigned
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Avg Response
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Conversion %
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Closure %
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      SLA Compliance
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {agentData.map((agent) => (
                    <tr key={agent.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-slate-900">{agent.name}</p>
                          <p className="text-xs text-slate-500">{agent.team}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {agent.leadsAssigned}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={cn(
                            "text-sm font-medium",
                            agent.avgResponseTime <= 2 ? "text-emerald-600" : "text-amber-600"
                          )}
                        >
                          {agent.avgResponseTime}h
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {agent.conversionRate}%
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-slate-700">
                        {agent.closureRate}%
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                            agent.slaCompliance >= 90
                              ? "bg-emerald-100 text-emerald-700"
                              : agent.slaCompliance >= 80
                                ? "bg-amber-100 text-amber-700"
                                : "bg-red-100 text-red-700"
                          )}
                        >
                          {agent.slaCompliance}%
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
