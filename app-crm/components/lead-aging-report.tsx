"use client"

import { useState, useEffect, useMemo } from "react"
import { Loader2, Clock, AlertTriangle, Users, Calendar, Download, Bookmark, ChevronDown, ChevronUp, Check, X, Filter } from "lucide-react"
import { reportsApi } from "@/lib/api/reports"
import { toast } from "sonner"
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

const bucketColors = ["#94a3b8", "#64748b", "#f59e0b", "#ef4444"]
const savedViews = ["Default View", "Stale Leads Focus", "By Owner", "Critical Only"]
const dateRanges = ["Last 7 Days", "Last 14 Days", "Last 30 Days", "Last 90 Days", "Custom"]

export function LeadAgingReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [selectedOwners, setSelectedOwners] = useState<string[]>(["All Owners"])
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(["All Statuses"])
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [agingBucketData, setAgingBucketData] = useState<any[]>([])
  const [agingByOwnerData, setAgingByOwnerData] = useState<any[]>([])
  const [agingTrendData, setAgingTrendData] = useState<any[]>([])
  const [staleLeadsData, setStaleLeadsData] = useState<any[]>([])
  const [ownerOptions, setOwnerOptions] = useState<{ id: string, name: string }[]>([{ id: "All Owners", name: "All Owners" }])
  const [sourceOptions, setSourceOptions] = useState<string[]>(["All Sources"])
  const [statusOptions, setStatusOptions] = useState<string[]>(["All Statuses"])

  const fetchMetadata = async () => {
    try {
      const [sourcesRes, ownersRes, statsRes] = await Promise.all([
        reportsApi.getLeadsReport({ type: 'lead-sources' }),
        reportsApi.getLeadsReport({ type: 'lead-owners' }),
        reportsApi.getLeadsReport({ type: 'status-distribution' })
      ])
      if (sourcesRes.success) setSourceOptions(["All Sources", ...sourcesRes.data])
      if (ownersRes.success) setOwnerOptions([{ id: "All Owners", name: "All Owners" }, ...ownersRes.data])
      if (statsRes.success) setStatusOptions(["All Statuses", ...statsRes.data.map((s: any) => s.status_value)])
    } catch (e) {
      console.error(e)
    }
  }

  const fetchData = async () => {
    try {
      setRefreshing(true)
      const commonParams = {
        sources: selectedSources,
        owner: selectedOwners,
        status: selectedStatuses,
      }

      const [perfRes, staleRes, trendRes] = await Promise.all([
        reportsApi.getLeadsReport({ type: 'aging-performance', ...commonParams }),
        reportsApi.getLeadsReport({ type: 'aging-stale', ...commonParams }),
        reportsApi.getLeadsReport({ type: 'aging-trend', ...commonParams })
      ])

      if (perfRes.success) {
        setAgingBucketData(perfRes.data.buckets || [])
        setAgingByOwnerData(perfRes.data.byOwner || [])
      }
      if (staleRes.success) {
        setStaleLeadsData(staleRes.data || [])
      }
      if (trendRes.success) {
        setAgingTrendData(trendRes.data || [])
      }
      if (perfRes.success && perfRes.data.buckets.length === 0) {
        setAgingBucketData([
          { bucket: "0-2 days", leads: 0 },
          { bucket: "3-7 days", leads: 0 },
          { bucket: "8-14 days", leads: 0 },
          { bucket: "15+ days", leads: 0 }
        ])
      }
    } catch (e) {
      toast.error("Failed to load aging data")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchMetadata()
    fetchData()
  }, [])

  useEffect(() => {
    fetchData()
  }, [dateRange, selectedOwners, selectedSources, selectedStatuses])

  // KPI calculations
  const totalActiveLeads = useMemo(() => agingBucketData.reduce((sum, b) => sum + parseInt(b.leads), 0), [agingBucketData])
  const leadsAged7Plus = useMemo(() => {
    const bucket7 = agingBucketData.find(b => b.bucket === '8-14 days')
    const bucket15 = agingBucketData.find(b => b.bucket === '15+ days')
    return (parseInt(bucket7?.leads || 0) + parseInt(bucket15?.leads || 0))
  }, [agingBucketData])
  const leadsAged15Plus = useMemo(() => {
    const bucket15 = agingBucketData.find(b => b.bucket === '15+ days')
    return parseInt(bucket15?.leads || 0)
  }, [agingBucketData])
  const oldestPendingLead = useMemo(() => staleLeadsData.length > 0 ? Math.max(...staleLeadsData.map(l => l.age)) : 0, [staleLeadsData])

  // Insights
  const insights = useMemo(() => {
    const gen = []
    const aged7Percent = totalActiveLeads > 0 ? (leadsAged7Plus / totalActiveLeads) * 100 : 0

    if (aged7Percent > 20) {
      gen.push({
        type: "warning" as const,
        title: `${aged7Percent.toFixed(1)}% of leads aged 7+ days`,
        description: `${leadsAged7Plus} leads have been untouched for more than a week, risking engagement decay.`,
      })
    }

    const topAgedOwner = agingByOwnerData.length > 0 ? agingByOwnerData[0] : null
    if (topAgedOwner && topAgedOwner.aged15Plus > 5) {
      gen.push({
        type: "critical" as const,
        title: `High staging for ${topAgedOwner.owner}`,
        description: `${topAgedOwner.owner} has ${topAgedOwner.aged15Plus} leads older than 15 days. Consider reassignment.`,
      })
    }

    if (agingTrendData.length > 1) {
      const last = agingTrendData[agingTrendData.length - 1]
      const prev = agingTrendData[agingTrendData.length - 2]
      if (last.aged15Plus < prev.aged15Plus) {
        gen.push({
          type: "positive" as const,
          title: "Aging trend improving",
          description: "15+ day leads are decreasing compared to previous week. Follow-up discipline is improving.",
        })
      }
    }

    if (gen.length === 0) {
      gen.push({
        type: "positive" as const,
        title: "Aging within healthy limits",
        description: "Leads are being contacted and progressed in a timely manner.",
      })
    }

    return gen
  }, [totalActiveLeads, leadsAged7Plus, agingByOwnerData, agingTrendData])

  const getBucketColor = (bucket: string) => {
    switch (bucket) {
      case "0-2 days": return "#94a3b8"
      case "3-7 days": return "#64748b"
      case "8-14 days": return "#f59e0b"
      case "15+ days": return "#ef4444"
      default: return "#cbd5e1"
    }
  }

  const toggleOwner = (ownerId: string) => {
    if (ownerId === "All Owners") {
      setSelectedOwners(["All Owners"])
    } else {
      const newSelection = selectedOwners.includes(ownerId)
        ? selectedOwners.filter(o => o !== ownerId)
        : [...selectedOwners.filter(o => o !== "All Owners"), ownerId]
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
    <div className="min-h-screen bg-background text-foreground">

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-card border-b border-border px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground">
              <Calendar size={16} className="mr-2 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dateRanges.map((range: string) => (
                <SelectItem key={range} value={range}>{range}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Owner Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-background border-border text-foreground hover:bg-muted/50">
                <Users size={16} className="text-muted-foreground" />
                {selectedOwners.includes("All Owners") ? "All Owners" : `${selectedOwners.length} Selected`}
                <ChevronDown size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 max-h-[300px] overflow-y-auto bg-card border-border text-card-foreground">
              {ownerOptions.map((owner) => (
                <DropdownMenuItem
                  key={owner.id}
                  onClick={(e) => { e.preventDefault(); toggleOwner(owner.id); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center transition-colors",
                    selectedOwners.includes(owner.id) ? "bg-primary border-primary text-primary-foreground" : "border-input bg-background"
                  )}>
                    {selectedOwners.includes(owner.id) && <Check size={12} className="text-primary-foreground" />}
                  </div>
                  {owner.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Source Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-background border-border text-foreground hover:bg-muted/50">
                {selectedSources.includes("All Sources") ? "All Sources" : `${selectedSources.length} Sources`}
                <ChevronDown size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 max-h-[300px] overflow-y-auto bg-card border-border text-card-foreground">
              {sourceOptions.map((source) => (
                <DropdownMenuItem
                  key={source}
                  onClick={(e) => { e.preventDefault(); toggleSource(source); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center transition-colors",
                    selectedSources.includes(source) ? "bg-primary border-primary text-primary-foreground" : "border-input bg-background"
                  )}>
                    {selectedSources.includes(source) && <Check size={12} className="text-primary-foreground" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Status Multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-background border-border text-foreground hover:bg-muted/50">
                {selectedStatuses.includes("All Statuses") ? "All Statuses" : `${selectedStatuses.length} Statuses`}
                <ChevronDown size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 max-h-[300px] overflow-y-auto bg-card border-border text-card-foreground">
              {statusOptions.map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={(e) => { e.preventDefault(); toggleStatus(status); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center transition-colors",
                    selectedStatuses.includes(status) ? "bg-primary border-primary text-primary-foreground" : "border-input bg-background"
                  )}>
                    {selectedStatuses.includes(status) && <Check size={12} className="text-primary-foreground" />}
                  </div>
                  {status}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground hover:text-foreground">
              <X size={16} className="mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Filter Button */}
      <div className="md:hidden sticky top-0 z-30 bg-card border-b border-border px-4 py-3">
        <Button
          variant="outline"
          className="w-full justify-between bg-background border-border text-foreground"
          onClick={() => setMobileFiltersOpen(true)}
        >
          <div className="flex items-center gap-2">
            <Filter size={16} />
            Filters
            {hasActiveFilters && (
              <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full">Active</span>
            )}
          </div>
          <ChevronDown size={16} />
        </Button>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-card border-t border-border rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto text-card-foreground shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Filters</h3>
              <Button variant="ghost" size="sm" onClick={() => setMobileFiltersOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X size={20} />
              </Button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Date Range</label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground">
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
                <label className="text-sm font-medium text-foreground mb-2 block">Owner</label>
                <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto p-1">
                  {ownerOptions.map((owner) => (
                    <button
                      key={owner.id}
                      onClick={() => toggleOwner(owner.id)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedOwners.includes(owner.id)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {owner.name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Source</label>
                <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto p-1">
                  {sourceOptions.map((source) => (
                    <button
                      key={source}
                      onClick={() => toggleSource(source)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedSources.includes(source)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {source}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Status</label>
                <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto p-1">
                  {statusOptions.map((status) => (
                    <button
                      key={status}
                      onClick={() => toggleStatus(status)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedStatuses.includes(status)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1 bg-transparent border-border text-foreground" onClick={clearFilters}>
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
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground text-sm font-medium">Loading lead aging data...</p>
          </div>
        ) : (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Active Leads</p>
                    <p className="text-2xl font-semibold text-foreground mt-1">{totalActiveLeads.toLocaleString()}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <Users size={20} className="text-muted-foreground" />
                  </div>
                </div>
              </div>

              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Leads Aged 7+ Days</p>
                    <p className="text-2xl font-semibold text-amber-600 dark:text-amber-400 mt-1">{leadsAged7Plus}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{totalActiveLeads > 0 ? ((leadsAged7Plus / totalActiveLeads) * 100).toFixed(1) : 0}% of total</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 dark:bg-amber-950/40 flex items-center justify-center">
                    <Clock size={20} className="text-amber-600 dark:text-amber-400" />
                  </div>
                </div>
              </div>

              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Leads Aged 15+ Days</p>
                    <p className="text-2xl font-semibold text-red-600 dark:text-red-400 mt-1">{leadsAged15Plus}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{totalActiveLeads > 0 ? ((leadsAged15Plus / totalActiveLeads) * 100).toFixed(1) : 0}% of total</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-red-500/10 dark:bg-red-950/40 flex items-center justify-center">
                    <AlertTriangle size={20} className="text-red-600 dark:text-red-400" />
                  </div>
                </div>
              </div>

              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Oldest Pending Lead</p>
                    <p className="text-2xl font-semibold text-foreground mt-1">{oldestPendingLead} days</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Requires immediate action</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <Calendar size={20} className="text-muted-foreground" />
                  </div>
                </div>
              </div>
            </div>

            {/* Primary Visualization - Lead Aging Distribution */}
            <div className="bg-card rounded-lg border border-border p-4 sm:p-6 shadow-xs">
              <h3 className="text-base font-semibold text-foreground mb-6">Lead Aging Distribution</h3>
              <div className="h-64 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={agingBucketData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="bucket"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "currentColor" }}
                      className="text-muted-foreground"
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "currentColor" }}
                      className="text-muted-foreground"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: "8px",
                        color: "var(--card-foreground)",
                        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                      }}
                      formatter={(value: number) => [value, "Leads"]}
                    />
                    <Bar dataKey="leads" radius={[4, 4, 0, 0]}>
                      {agingBucketData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getBucketColor(entry.bucket)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-4 mt-4 pt-4 border-t border-border">
                {agingBucketData.map((bucket) => (
                  <div key={bucket.bucket} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: getBucketColor(bucket.bucket) }} />
                    <span className="text-sm text-muted-foreground">{bucket.bucket}</span>
                    <span className="text-sm font-medium text-foreground">{bucket.leads}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Secondary Visualizations */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Aging by Owner */}
              <div className="lg:col-span-1 bg-card rounded-lg border border-border p-4 sm:p-6 shadow-xs">
                <h3 className="text-base font-semibold text-foreground mb-4">Aging by Owner</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agingByOwnerData} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="var(--border)" />
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" />
                      <YAxis
                        dataKey="owner"
                        type="category"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "currentColor" }}
                        width={90}
                        className="text-foreground font-medium"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: "8px",
                          color: "var(--card-foreground)",
                        }}
                      />
                      <Bar dataKey="aged7Plus" name="7+ Days" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={12} />
                      <Bar dataKey="aged15Plus" name="15+ Days" fill="#ef4444" radius={[0, 4, 4, 0]} barSize={12} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-sm bg-amber-500" />
                    <span className="text-xs text-muted-foreground">7+ Days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-sm bg-red-500" />
                    <span className="text-xs text-muted-foreground">15+ Days</span>
                  </div>
                </div>
              </div>

              {/* Aging Trend Over Time */}
              <div className="lg:col-span-1 bg-card rounded-lg border border-border p-4 sm:p-6 shadow-xs">
                <h3 className="text-base font-semibold text-foreground mb-4">Aging Trend Over Time</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={agingTrendData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                      <XAxis
                        dataKey="week"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "currentColor" }}
                        className="text-muted-foreground"
                      />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: "8px",
                          color: "var(--card-foreground)",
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
                <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <span className="text-xs text-muted-foreground">7+ Days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <span className="text-xs text-muted-foreground">15+ Days</span>
                  </div>
                </div>
              </div>

              {/* Insights Panel */}
              <div className="lg:col-span-1 bg-card rounded-lg border border-border p-4 sm:p-6 shadow-xs">
                <h3 className="text-base font-semibold text-foreground mb-4">Aging Insights</h3>
                <div className="space-y-3">
                  {insights.map((insight, index) => (
                    <div
                      key={index}
                      className={cn(
                        "p-3 rounded-lg border transition-colors",
                        insight.type === "warning" && "bg-amber-500/10 border-amber-500/30 text-foreground",
                        insight.type === "critical" && "bg-red-500/10 border-red-500/30 text-foreground",
                        insight.type === "positive" && "bg-emerald-500/10 border-emerald-500/30 text-foreground"
                      )}
                    >
                      <p className={cn(
                        "text-sm font-medium",
                        insight.type === "warning" && "text-amber-800 dark:text-amber-300",
                        insight.type === "critical" && "text-red-800 dark:text-red-300",
                        insight.type === "positive" && "text-emerald-800 dark:text-emerald-300"
                      )}>
                        {insight.title}
                      </p>
                      <p className={cn(
                        "text-xs mt-1",
                        insight.type === "warning" && "text-amber-700 dark:text-amber-400",
                        insight.type === "critical" && "text-red-700 dark:text-red-400",
                        insight.type === "positive" && "text-emerald-700 dark:text-emerald-400"
                      )}>
                        {insight.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Collapsible Stale Leads Table */}
            <div className="bg-card rounded-lg border border-border shadow-xs">
              <button
                onClick={() => setTableExpanded(!tableExpanded)}
                className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-semibold text-foreground">Stale Leads (15+ Days)</h3>
                  <span className="text-xs bg-red-500/10 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full font-medium">
                    {staleLeadsData.length} leads
                  </span>
                </div>
                {tableExpanded ? <ChevronUp size={20} className="text-muted-foreground" /> : <ChevronDown size={20} className="text-muted-foreground" />}
              </button>

              {tableExpanded && (
                <div className="border-t border-border">
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-muted/40 border-b border-border">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lead Name</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Source</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Owner</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lead Age</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Last Activity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {staleLeadsData.map((lead) => (
                          <tr
                            key={lead.id}
                            className={cn(
                              "border-b border-border hover:bg-muted/30 transition-colors",
                              lead.age >= 20 && "bg-red-500/10 dark:bg-red-950/20"
                            )}
                          >
                            <td className="px-4 py-3 text-sm font-medium text-foreground">{lead.name}</td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">{lead.source}</td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">{lead.owner}</td>
                            <td className="px-4 py-3">
                              <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground font-medium">
                                {lead.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className={cn(
                                "text-sm font-medium px-2 py-1 rounded",
                                lead.age >= 20 ? "bg-red-500/20 text-red-600 dark:text-red-400" : "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                              )}>
                                {lead.age} days
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">{lead.lastActivity || lead.last_activity}</td>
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
                          lead.age >= 20 ? "bg-red-500/10 border-red-500/30" : "bg-card border-border"
                        )}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <p className="font-medium text-foreground">{lead.name}</p>
                          <span className={cn(
                            "text-xs font-medium px-2 py-1 rounded",
                            lead.age >= 20 ? "bg-red-500/20 text-red-600 dark:text-red-400" : "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                          )}>
                            {lead.age} days
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-muted-foreground">Source:</span>
                            <span className="ml-1 text-foreground">{lead.source}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Owner:</span>
                            <span className="ml-1 text-foreground">{lead.owner}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Status:</span>
                            <span className="ml-1 text-foreground">{lead.status}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Last:</span>
                            <span className="ml-1 text-foreground">{lead.lastActivity || lead.last_activity}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
