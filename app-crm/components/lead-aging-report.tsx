"use client"

import { useState } from "react"
import { Clock, AlertTriangle, Users, Calendar, Download, Bookmark, ChevronDown, ChevronUp, Check, X, Filter } from "lucide-react"
import { cn } from "@/lib/utils"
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
} from "recharts"

// Saved views
const savedViews = ["Default View", "Stale Leads Focus", "By Owner", "Critical Only"]

// Date range options
const dateRanges = ["Last 7 Days", "Last 14 Days", "Last 30 Days", "Last 90 Days", "Custom"]

// Filter options
const owners = ["All Owners", "John Smith", "Sarah Johnson", "Mike Chen", "Emily Davis", "Alex Wilson"]
const sources = ["All Sources", "Website", "LinkedIn", "Referral", "Trade Show", "Cold Call"]
const statuses = ["All Statuses", "New", "Contacted", "Qualified", "Proposal", "Negotiation"]

// Aging bucket data for stacked bar chart
const agingBucketData = [
  { bucket: "0-2 days", leads: 342, value: 456000 },
  { bucket: "3-7 days", leads: 287, value: 389000 },
  { bucket: "8-14 days", leads: 156, value: 234000 },
  { bucket: "15+ days", leads: 98, value: 167000 },
]

// Colors for aging buckets (subtle, increasing intensity)
const bucketColors = ["#94a3b8", "#64748b", "#f59e0b", "#ef4444"]

// Aging by owner data
const agingByOwnerData = [
  { owner: "John Smith", aged7Plus: 28, aged15Plus: 12 },
  { owner: "Sarah Johnson", aged7Plus: 22, aged15Plus: 8 },
  { owner: "Mike Chen", aged7Plus: 31, aged15Plus: 15 },
  { owner: "Emily Davis", aged7Plus: 18, aged15Plus: 6 },
  { owner: "Alex Wilson", aged7Plus: 25, aged15Plus: 11 },
]

// Aging trend over time
const agingTrendData = [
  { week: "Week 1", aged7Plus: 85, aged15Plus: 42 },
  { week: "Week 2", aged7Plus: 92, aged15Plus: 48 },
  { week: "Week 3", aged7Plus: 78, aged15Plus: 38 },
  { week: "Week 4", week: "Week 4", aged7Plus: 88, aged15Plus: 45 },
  { week: "Week 5", aged7Plus: 95, aged15Plus: 52 },
  { week: "Week 6", aged7Plus: 82, aged15Plus: 40 },
  { week: "Week 7", aged7Plus: 76, aged15Plus: 35 },
  { week: "Week 8", aged7Plus: 70, aged15Plus: 32 },
]

// Stale leads data
const staleLeadsData = [
  { id: 1, name: "Enterprise Corp", source: "Website", owner: "John Smith", status: "Qualified", age: 23, lastActivity: "2024-01-05" },
  { id: 2, name: "Tech Solutions Ltd", source: "LinkedIn", owner: "Sarah Johnson", status: "Contacted", age: 19, lastActivity: "2024-01-09" },
  { id: 3, name: "Global Industries", source: "Referral", owner: "Mike Chen", status: "Proposal", age: 18, lastActivity: "2024-01-10" },
  { id: 4, name: "Startup Ventures", source: "Trade Show", owner: "Emily Davis", status: "Qualified", age: 17, lastActivity: "2024-01-11" },
  { id: 5, name: "Innovation Inc", source: "Cold Call", owner: "Alex Wilson", status: "Contacted", age: 16, lastActivity: "2024-01-12" },
  { id: 6, name: "Future Systems", source: "Website", owner: "John Smith", status: "New", age: 15, lastActivity: "2024-01-13" },
  { id: 7, name: "Digital Dynamics", source: "LinkedIn", owner: "Mike Chen", status: "Qualified", age: 22, lastActivity: "2024-01-06" },
  { id: 8, name: "Cloud Nine Corp", source: "Referral", owner: "Sarah Johnson", status: "Proposal", age: 20, lastActivity: "2024-01-08" },
]

// Insights
const insights = [
  {
    type: "warning" as const,
    title: "28% of leads aged 7+ days",
    description: "124 leads have been untouched for more than a week, risking engagement decay.",
  },
  {
    type: "critical" as const,
    title: "Concentration in two agents",
    description: "Mike Chen and John Smith account for 54% of all 15+ day leads. Consider reassignment.",
  },
  {
    type: "positive" as const,
    title: "Aging trend improving",
    description: "15+ day leads decreased by 24% over the past 4 weeks. Follow-up discipline is improving.",
  },
]

// KPI calculations
const totalActiveLeads = agingBucketData.reduce((sum, b) => sum + b.leads, 0)
const leadsAged7Plus = agingBucketData[2].leads + agingBucketData[3].leads
const leadsAged15Plus = agingBucketData[3].leads
const oldestPendingLead = Math.max(...staleLeadsData.map(l => l.age))

export function LeadAgingReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [selectedOwners, setSelectedOwners] = useState<string[]>(["All Owners"])
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(["All Statuses"])
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const toggleOwner = (owner: string) => {
    if (owner === "All Owners") {
      setSelectedOwners(["All Owners"])
    } else {
      const newSelection = selectedOwners.includes(owner)
        ? selectedOwners.filter(o => o !== owner)
        : [...selectedOwners.filter(o => o !== "All Owners"), owner]
      setSelectedOwners(newSelection.length === 0 ? ["All Owners"] : newSelection)
    }
  }

  const toggleSource = (source: string) => {
    if (source === "All Sources") {
      setSelectedSources(["All Sources"])
    } else {
      const newSelection = selectedSources.includes(source)
        ? selectedSources.filter(s => s !== source)
        : [...selectedSources.filter(s => s !== "All Sources"), source]
      setSelectedSources(newSelection.length === 0 ? ["All Sources"] : newSelection)
    }
  }

  const toggleStatus = (status: string) => {
    if (status === "All Statuses") {
      setSelectedStatuses(["All Statuses"])
    } else {
      const newSelection = selectedStatuses.includes(status)
        ? selectedStatuses.filter(s => s !== status)
        : [...selectedStatuses.filter(s => s !== "All Statuses"), status]
      setSelectedStatuses(newSelection.length === 0 ? ["All Statuses"] : newSelection)
    }
  }

  const clearFilters = () => {
    setDateRange("Last 30 Days")
    setSelectedOwners(["All Owners"])
    setSelectedSources(["All Sources"])
    setSelectedStatuses(["All Statuses"])
  }

  const hasActiveFilters = dateRange !== "Last 30 Days" || 
    !selectedOwners.includes("All Owners") || 
    !selectedSources.includes("All Sources") ||
    !selectedStatuses.includes("All Statuses")

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">Lead Aging</h1>
            <p className="text-sm text-slate-500 mt-1">Monitor pending leads and identify follow-up delays</p>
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

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[160px] bg-white">
              <Calendar size={16} className="mr-2 text-slate-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dateRanges.map((range) => (
                <SelectItem key={range} value={range}>{range}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Owner Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-white">
                <Users size={16} className="text-slate-400" />
                {selectedOwners.includes("All Owners") ? "All Owners" : `${selectedOwners.length} Selected`}
                <ChevronDown size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {owners.map((owner) => (
                <DropdownMenuItem
                  key={owner}
                  onClick={(e) => { e.preventDefault(); toggleOwner(owner); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                    selectedOwners.includes(owner) ? "bg-slate-900 border-slate-900" : "border-slate-300"
                  )}>
                    {selectedOwners.includes(owner) && <Check size={12} className="text-white" />}
                  </div>
                  {owner}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Source Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-white">
                {selectedSources.includes("All Sources") ? "All Sources" : `${selectedSources.length} Sources`}
                <ChevronDown size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {sources.map((source) => (
                <DropdownMenuItem
                  key={source}
                  onClick={(e) => { e.preventDefault(); toggleSource(source); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                    selectedSources.includes(source) ? "bg-slate-900 border-slate-900" : "border-slate-300"
                  )}>
                    {selectedSources.includes(source) && <Check size={12} className="text-white" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Status Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-white">
                {selectedStatuses.includes("All Statuses") ? "All Statuses" : `${selectedStatuses.length} Statuses`}
                <ChevronDown size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {statuses.map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={(e) => { e.preventDefault(); toggleStatus(status); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                    selectedStatuses.includes(status) ? "bg-slate-900 border-slate-900" : "border-slate-300"
                  )}>
                    {selectedStatuses.includes(status) && <Check size={12} className="text-white" />}
                  </div>
                  {status}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-500">
              <X size={16} className="mr-1" />
              Clear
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
          <div className="flex items-center gap-2">
            <Filter size={16} />
            Filters
            {hasActiveFilters && (
              <span className="bg-slate-900 text-white text-xs px-2 py-0.5 rounded-full">Active</span>
            )}
          </div>
          <ChevronDown size={16} />
        </Button>
      </div>

      {/* Mobile Filter Bottom Sheet */}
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
                    {dateRanges.map((range) => (
                      <SelectItem key={range} value={range}>{range}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Owner</label>
                <div className="flex flex-wrap gap-2">
                  {owners.map((owner) => (
                    <button
                      key={owner}
                      onClick={() => toggleOwner(owner)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedOwners.includes(owner)
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-300"
                      )}
                    >
                      {owner}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Source</label>
                <div className="flex flex-wrap gap-2">
                  {sources.map((source) => (
                    <button
                      key={source}
                      onClick={() => toggleSource(source)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedSources.includes(source)
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-300"
                      )}
                    >
                      {source}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Status</label>
                <div className="flex flex-wrap gap-2">
                  {statuses.map((status) => (
                    <button
                      key={status}
                      onClick={() => toggleStatus(status)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedStatuses.includes(status)
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-300"
                      )}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1 bg-transparent" onClick={clearFilters}>
                Clear All
              </Button>
              <Button className="flex-1" onClick={() => setMobileFiltersOpen(false)}>
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Total Active Leads</p>
                <p className="text-2xl font-semibold text-slate-900 mt-1">{totalActiveLeads.toLocaleString()}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <Users size={20} className="text-slate-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Leads Aged 7+ Days</p>
                <p className="text-2xl font-semibold text-amber-600 mt-1">{leadsAged7Plus}</p>
                <p className="text-xs text-slate-400 mt-0.5">{((leadsAged7Plus / totalActiveLeads) * 100).toFixed(1)}% of total</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
                <Clock size={20} className="text-amber-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Leads Aged 15+ Days</p>
                <p className="text-2xl font-semibold text-red-500 mt-1">{leadsAged15Plus}</p>
                <p className="text-xs text-slate-400 mt-0.5">{((leadsAged15Plus / totalActiveLeads) * 100).toFixed(1)}% of total</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                <AlertTriangle size={20} className="text-red-500" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Oldest Pending Lead</p>
                <p className="text-2xl font-semibold text-slate-900 mt-1">{oldestPendingLead} days</p>
                <p className="text-xs text-slate-400 mt-0.5">Requires immediate action</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <Calendar size={20} className="text-slate-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Primary Visualization - Lead Aging Distribution */}
        <div className="bg-white rounded-lg border border-slate-200 p-4 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-6">Lead Aging Distribution</h3>
          <div className="h-64 sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingBucketData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="bucket" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                  formatter={(value: number) => [value, "Leads"]}
                />
                <Bar dataKey="leads" radius={[4, 4, 0, 0]}>
                  {agingBucketData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={bucketColors[index]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div className="flex flex-wrap justify-center gap-4 mt-4 pt-4 border-t border-slate-100">
            {agingBucketData.map((bucket, index) => (
              <div key={bucket.bucket} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: bucketColors[index] }} />
                <span className="text-sm text-slate-600">{bucket.bucket}</span>
                <span className="text-sm font-medium text-slate-900">{bucket.leads}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Secondary Visualizations */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Aging by Owner */}
          <div className="lg:col-span-1 bg-white rounded-lg border border-slate-200 p-4 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Aging by Owner</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={agingByOwnerData} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis 
                    dataKey="owner" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    width={90}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="aged7Plus" name="7+ Days" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={12} />
                  <Bar dataKey="aged15Plus" name="15+ Days" fill="#ef4444" radius={[0, 4, 4, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-amber-500" />
                <span className="text-xs text-slate-600">7+ Days</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-red-500" />
                <span className="text-xs text-slate-600">15+ Days</span>
              </div>
            </div>
          </div>

          {/* Aging Trend Over Time */}
          <div className="lg:col-span-1 bg-white rounded-lg border border-slate-200 p-4 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Aging Trend Over Time</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={agingTrendData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="week" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="aged7Plus" 
                    name="7+ Days" 
                    stroke="#f59e0b" 
                    strokeWidth={2}
                    dot={{ fill: "#f59e0b", strokeWidth: 0, r: 4 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="aged15Plus" 
                    name="15+ Days" 
                    stroke="#ef4444" 
                    strokeWidth={2}
                    dot={{ fill: "#ef4444", strokeWidth: 0, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="text-xs text-slate-600">7+ Days</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-xs text-slate-600">15+ Days</span>
              </div>
            </div>
          </div>

          {/* Insights Panel */}
          <div className="lg:col-span-1 bg-white rounded-lg border border-slate-200 p-4 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Aging Insights</h3>
            <div className="space-y-3">
              {insights.map((insight, index) => (
                <div 
                  key={index}
                  className={cn(
                    "p-3 rounded-lg border",
                    insight.type === "warning" && "bg-amber-50 border-amber-200",
                    insight.type === "critical" && "bg-red-50 border-red-200",
                    insight.type === "positive" && "bg-emerald-50 border-emerald-200"
                  )}
                >
                  <p className={cn(
                    "text-sm font-medium",
                    insight.type === "warning" && "text-amber-800",
                    insight.type === "critical" && "text-red-800",
                    insight.type === "positive" && "text-emerald-800"
                  )}>
                    {insight.title}
                  </p>
                  <p className={cn(
                    "text-xs mt-1",
                    insight.type === "warning" && "text-amber-700",
                    insight.type === "critical" && "text-red-700",
                    insight.type === "positive" && "text-emerald-700"
                  )}>
                    {insight.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Collapsible Stale Leads Table */}
        <div className="bg-white rounded-lg border border-slate-200">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <h3 className="text-base font-semibold text-slate-900">Stale Leads (15+ Days)</h3>
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                {staleLeadsData.length} leads
              </span>
            </div>
            {tableExpanded ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Lead Name</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Source</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Owner</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Status</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Lead Age</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Last Activity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staleLeadsData.map((lead) => (
                      <tr 
                        key={lead.id} 
                        className={cn(
                          "border-b border-slate-100 hover:bg-slate-50 transition-colors",
                          lead.age >= 20 && "bg-red-50/50"
                        )}
                      >
                        <td className="px-4 py-3 text-sm font-medium text-slate-900">{lead.name}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{lead.source}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{lead.owner}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
                            {lead.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={cn(
                            "text-sm font-medium px-2 py-1 rounded",
                            lead.age >= 20 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                          )}>
                            {lead.age} days
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-500">{lead.lastActivity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden p-4 space-y-3">
                {staleLeadsData.map((lead) => (
                  <div 
                    key={lead.id} 
                    className={cn(
                      "p-4 rounded-lg border",
                      lead.age >= 20 ? "bg-red-50 border-red-200" : "bg-white border-slate-200"
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <p className="font-medium text-slate-900">{lead.name}</p>
                      <span className={cn(
                        "text-xs font-medium px-2 py-1 rounded",
                        lead.age >= 20 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {lead.age} days
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-slate-500">Source:</span>
                        <span className="ml-1 text-slate-700">{lead.source}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Owner:</span>
                        <span className="ml-1 text-slate-700">{lead.owner}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Status:</span>
                        <span className="ml-1 text-slate-700">{lead.status}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Last:</span>
                        <span className="ml-1 text-slate-700">{lead.lastActivity}</span>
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
