"use client"

import { useState, useEffect, useMemo } from "react"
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
  Loader2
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
import { reportsApi } from "@/lib/api/reports"
import { statusApi, type LeadStatus } from "@/lib/api/statuses"
import { toast } from "sonner"

// Saved views
const savedViews = ["Default View", "Marketing View", "Sales View", "Monthly Review"]

// Stage level table data (will be dynamic)

interface Insight {
  type: "critical" | "warning" | "success"
  title: string
  description: string
  action?: string
}

// Insights data type definition

// Lead sources for filter (will be dynamic)

export function LeadFunnelReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [owner, setOwner] = useState("All Owners")
  const [status, setStatus] = useState("All Statuses")
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [funnelStages, setFunnelStages] = useState<any[]>([])
  const [trendData, setTrendData] = useState<any[]>([])
  const [sourceOptions, setSourceOptions] = useState<string[]>(["All Sources"])
  const [ownerOptions, setOwnerOptions] = useState<{ id: string, name: string }[]>([{ id: "All Owners", name: "All Owners" }])
  const [leadStatuses, setLeadStatuses] = useState<LeadStatus[]>([])

  const getDateParams = (range: string) => {
    const end = new Date();
    let start = new Date();
    switch (range) {
      case "Last 7 Days": start.setDate(end.getDate() - 7); break;
      case "Last 30 Days": start.setDate(end.getDate() - 30); break;
      case "Last 90 Days": start.setDate(end.getDate() - 90); break;
      case "This Year": start = new Date(end.getFullYear(), 0, 1); break;
      default: return {};
    }
    return { startDate: start.toISOString(), endDate: end.toISOString() };
  };

  useEffect(() => {
    fetchMetadata()
    fetchData()
  }, [])

  useEffect(() => {
    fetchData()
  }, [dateRange, selectedSources, owner, status])

  const fetchMetadata = async () => {
    try {
      const [sourcesRes, ownersRes, statusRes] = await Promise.all([
        reportsApi.getLeadsReport({ type: 'lead-sources' }),
        reportsApi.getLeadsReport({ type: 'lead-owners' }),
        statusApi.getStatuses()
      ])
      if (sourcesRes.success) setSourceOptions(["All Sources", ...sourcesRes.data])
      if (ownersRes.success) setOwnerOptions([{ id: "All Owners", name: "All Owners" }, ...ownersRes.data])
      if (statusRes && statusRes.data) setLeadStatuses(statusRes.data)
    } catch (e) {
      console.error(e)
    }
  }

  const fetchData = async () => {
    try {
      setRefreshing(true)
      const params = {
        type: 'funnel' as const,
        sources: selectedSources,
        owner: owner,
        status: status,
        ...getDateParams(dateRange)
      }

      const [funnelRes, trendRes] = await Promise.all([
        reportsApi.getLeadsReport(params),
        reportsApi.getLeadsReport({ ...params, type: 'funnel-trend' })
      ])

      if (funnelRes.success && funnelRes.data.stages) {
        setFunnelStages(funnelRes.data.stages)
      }

      if (trendRes.success && trendRes.data) {
        setTrendData(trendRes.data)
      }
    } catch (e) {
      toast.error("Failed to load funnel data")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const formatDuration = (days: number | string | null) => {
    if (days === null || days === "N/A" || isNaN(Number(days))) return "—";
    const totalSeconds = Math.round(Number(days) * 24 * 60 * 60);
    if (totalSeconds < 1) return "< 1s";

    const d = Math.floor(totalSeconds / (24 * 3600));
    const h = Math.floor((totalSeconds % (24 * 3600)) / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    const parts = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    if (d === 0 && h === 0 && m === 0 && s > 0) parts.push(`${s}s`);

    return parts.join(" ") || "—";
  }

  // Calculate KPIs
  const totalLeads = useMemo(() => funnelStages[0]?.count || 0, [funnelStages])

  // Total Qualified: WORKING + CONVERTED categories
  const qualifiedLeads = useMemo(() => {
    // Actually, in a funnel, everyone who REACHED 'Working' is qualified.
    // Let's find the count of the first stage with category WORKING or CONVERTED
    const firstQualifiedStage = funnelStages.find(s => s.category === 'WORKING' || s.category === 'CONVERTED')
    return firstQualifiedStage ? firstQualifiedStage.count : 0
  }, [funnelStages])

  const wonLeads = useMemo(() => funnelStages.find((s: any) => s.is_won)?.count || 0, [funnelStages])
  const disqualifiedLeads = useMemo(() => funnelStages.find((s: any) => s.is_lost)?.count || 0, [funnelStages])

  const qualificationRate = useMemo(() => totalLeads > 0 ? ((qualifiedLeads / totalLeads) * 100).toFixed(1) : "0.0", [totalLeads, qualifiedLeads])
  const conversionRate = useMemo(() => totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(1) : "0.0", [totalLeads, wonLeads])
  const disqualificationRate = useMemo(() => totalLeads > 0 ? ((disqualifiedLeads / totalLeads) * 100).toFixed(1) : "0.0", [totalLeads, disqualifiedLeads])

  // Derive Table Data and Drops
  const stageTableData = useMemo(() => {
    return funnelStages.map((stage: any, index: number) => {
      const prevStage = index > 0 ? funnelStages[index - 1] : null
      const dropOff = prevStage && prevStage.count > 0
        ? ((prevStage.count - stage.count) / prevStage.count * 100).toFixed(1)
        : "0.0"
      return {
        stage: stage.label,
        entered: prevStage ? prevStage.count : stage.count,
        exited: stage.count,
        dropOff: parseFloat(dropOff),
        avgTime: stage.avgTime
      }
    })
  }, [funnelStages])

  // Find largest drop-off stage
  const largestDropOffObj = useMemo(() => {
    const validDrops = stageTableData.filter((s: any) => s.dropOff > 0)
    return validDrops.length > 0 ? validDrops.sort((a: any, b: any) => b.dropOff - a.dropOff)[0] : null
  }, [stageTableData])

  const largestDropOff = largestDropOffObj?.stage || "N/A"

  // Derive progression data for bar chart
  const stageProgressionData = useMemo(() => {
    const transitions: any[] = []
    for (let i = 0; i < funnelStages.length - 1; i++) {
      const from = funnelStages[i]
      const to = funnelStages[i + 1]
      transitions.push({
        transition: `${from.label} → ${to.label}`,
        rate: from.count > 0 ? parseFloat(((to.count / from.count) * 100).toFixed(1)) : 0,
        leads: to.count
      })
    }
    return transitions
  }, [funnelStages])

  // Generate Dynamic Insights
  const insights = useMemo(() => {
    const generated: Insight[] = []

    // 1. Drop-off Insight
    if (largestDropOffObj && largestDropOffObj.dropOff > 30) {
      generated.push({
        type: "critical",
        title: `Highest drop-off at ${largestDropOffObj.stage} stage`,
        description: `${largestDropOffObj.dropOff}% of leads are dropping off at ${largestDropOffObj.stage}. Review the process or criteria for this stage.`,
        action: `Review ${largestDropOffObj.stage} criteria`
      })
    }

    // 2. Progression Insight
    const bestProgression = [...stageProgressionData].sort((a, b) => b.rate - a.rate)[0]
    if (bestProgression && bestProgression.rate > 50) {
      generated.push({
        type: "success",
        title: `Strong progression from ${bestProgression.transition.split(' → ')[0]}`,
        description: `${bestProgression.rate}% of leads successfully transition to the next stage.`,
      })
    }

    // 3. Overall Health
    if (parseFloat(conversionRate) > 20) {
      generated.push({
        type: "success",
        title: "Healthy funnel conversion rate",
        description: `Your overall conversion rate of ${conversionRate}% is above target benchmarks.`,
      })
    } else if (parseFloat(conversionRate) < 5 && totalLeads > 10) {
      generated.push({
        type: "warning",
        title: "Low conversion rate detected",
        description: `Only ${conversionRate}% of leads are winning. Highly consider reviewing your sales follow-up process.`,
        action: "Audit sales process"
      })
    }

    return generated.length > 0 ? generated : [
      {
        type: "success",
        title: "Funnel data is being analyzed",
        description: "Insights will appear here as more lead activity is recorded."
      }
    ] as Insight[]
  }, [largestDropOffObj, stageProgressionData, qualificationRate, totalLeads])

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

  // Calculate funnel widths safely
  const maxCount = useMemo(() => {
    const counts = funnelStages.map((s: any) => s.count)
    return counts.length > 0 ? Math.max(...counts, 1) : 1
  }, [funnelStages])

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-card border-b border-border px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground">
              <Calendar size={14} className="mr-2 text-muted-foreground" />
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
              <Button variant="outline" className="gap-2 bg-background border-border text-foreground hover:bg-muted/50">
                <Filter size={14} />
                {selectedSources.includes("All Sources") ? "All Sources" : `${selectedSources.length} Sources`}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 bg-card border-border text-card-foreground">
              {sourceOptions.map((source) => (
                <DropdownMenuItem
                  key={source}
                  onClick={() => toggleSource(source)}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 rounded border mr-2 flex items-center justify-center transition-colors",
                    selectedSources.includes(source) ? "bg-primary border-primary text-primary-foreground" : "border-input bg-background"
                  )}>
                    {selectedSources.includes(source) && <Check size={12} className="text-primary-foreground" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Owner */}
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ownerOptions.map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status (Optional for now as funnel covers statuses) */}
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[140px] bg-background border-border text-foreground">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Statuses">All Statuses</SelectItem>
              {leadStatuses.map((s: LeadStatus) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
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
              className="text-muted-foreground hover:text-foreground"
            >
              Clear filters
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
                    <SelectItem value="Last 7 Days">Last 7 Days</SelectItem>
                    <SelectItem value="Last 30 Days">Last 30 Days</SelectItem>
                    <SelectItem value="Last 90 Days">Last 90 Days</SelectItem>
                    <SelectItem value="This Year">This Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Lead Source</label>
                <div className="flex flex-wrap gap-2">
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
                <label className="text-sm font-medium text-foreground mb-2 block">Owner</label>
                <Select value={owner} onValueChange={setOwner}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ownerOptions.map((o) => (
                      <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Status</label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {leadStatuses.map((s: LeadStatus) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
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
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground text-sm font-medium">Loading funnel analytics...</p>
          </div>
        ) : (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Leads */}
              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Leads Entered</p>
                    <p className="text-2xl font-semibold text-foreground mt-1">{totalLeads.toLocaleString()}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp size={14} className="text-emerald-500" />
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">+12.4%</span>
                      <span className="text-xs text-muted-foreground">vs last period</span>
                    </div>
                  </div>
                  <div className="p-2 bg-muted rounded-lg">
                    <Users size={20} className="text-muted-foreground" />
                  </div>
                </div>
              </div>

              {/* Conversion Rate */}
              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Won / Conversion Rate</p>
                    <p className="text-2xl font-semibold text-foreground mt-1">{conversionRate}%</p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp size={14} className="text-emerald-500" />
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">+2.1%</span>
                      <span className="text-xs text-muted-foreground">vs last period</span>
                    </div>
                  </div>
                  <div className="p-2 bg-emerald-500/10 dark:bg-emerald-950/40 rounded-lg">
                    <UserCheck size={20} className="text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
              </div>

              {/* Disqualification Rate */}
              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Disqualification Rate</p>
                    <p className="text-2xl font-semibold text-foreground mt-1">{disqualificationRate}%</p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingDown size={14} className="text-amber-500" />
                      <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">+0.8%</span>
                      <span className="text-xs text-muted-foreground">vs last period</span>
                    </div>
                  </div>
                  <div className="p-2 bg-red-500/10 dark:bg-red-950/40 rounded-lg">
                    <TrendingDown size={20} className="text-red-600 dark:text-red-400" />
                  </div>
                </div>
              </div>

              {/* Largest Drop-Off Stage */}
              <div className="bg-card rounded-lg border border-border p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Largest Drop-Off Stage</p>
                    <p className="text-2xl font-semibold text-foreground mt-1">{largestDropOff}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <span className="text-xs text-muted-foreground">{largestDropOffObj?.dropOff || 0}% drop-off rate</span>
                    </div>
                  </div>
                  <div className="p-2 bg-amber-500/10 dark:bg-amber-950/40 rounded-lg">
                    <AlertTriangle size={20} className="text-amber-600 dark:text-amber-400" />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-card rounded-lg border border-border p-5">
              <h3 className="text-base font-semibold text-foreground mb-6">Lead Lifecycle Funnel</h3>

              <div className="flex flex-col items-center space-y-1">
                {funnelStages
                  .filter(s => !s.is_lost) // Don't show 'Lost' in the middle of the funnel flow
                  .map((stage, index, sortedArr) => {
                    const maxCountVal = sortedArr[0]?.count || 1
                    const nextStage = index < sortedArr.length - 1 ? sortedArr[index + 1] : null
                    const dropOff = nextStage
                      ? (stage.count > 0 ? (((stage.count - nextStage.count) / stage.count) * 100).toFixed(1) : "0.0")
                      : null

                    return (
                      <div key={stage.id} className="w-full max-w-3xl">
                        {/* Stage bar */}
                        <div className="flex items-center gap-4">
                          <div className="w-24 md:w-32 shrink-0 text-right">
                            <p className="text-sm font-medium text-foreground">{stage.label}</p>
                          </div>
                          <div className="flex-1 flex justify-center">
                            <div
                              className="h-14 md:h-16 rounded-lg transition-all duration-500 flex items-center justify-center relative overflow-hidden"
                              style={{
                                width: `${Math.max((stage.count / maxCountVal) * 100, 5)}%`,
                                backgroundColor: stage.color,
                                minWidth: stage.count > 0 ? "60px" : "40px"
                              }}
                            >
                              <span className="text-white text-sm md:text-base font-semibold z-10">
                                {stage.count.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <div className="w-20 md:w-24 shrink-0">
                            <p className="text-sm font-semibold text-foreground">
                              {((stage.count / maxCountVal) * 100).toFixed(1)}%
                            </p>
                            <p className="text-xs text-muted-foreground">of total</p>
                          </div>
                        </div>

                        {/* Drop-off indicator (Shown below the bar) */}
                        {nextStage && (
                          <div className="flex items-center justify-center py-2">
                            <div className="flex items-center gap-2 px-3 py-1 bg-muted/60 dark:bg-slate-800/80 rounded-full border border-border/40">
                              <ArrowDown size={12} className="text-muted-foreground" />
                              <span className={cn(
                                "text-xs font-medium",
                                Number(dropOff) > 100 ? "text-red-600 dark:text-red-400" : (Number(dropOff) > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground")
                              )}>
                                {dropOff}%
                              </span>
                              <span className="text-xs text-muted-foreground">drop-off</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
              </div>

              {/* Funnel Summary */}
              <div className="mt-6 pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-center gap-6 text-center">
                <div>
                  <p className="text-sm text-muted-foreground">Overall Qualification Rate</p>
                  <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{qualificationRate}%</p>
                </div>
                <div className="hidden sm:block w-px h-10 bg-border" />
                <div>
                  <p className="text-sm text-muted-foreground">Total Qualified</p>
                  <p className="text-2xl font-semibold text-foreground">{qualifiedLeads.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Secondary Visualizations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Stage Progression Breakdown */}
              <div className="bg-card rounded-lg border border-border p-5">
                <h3 className="text-base font-semibold text-foreground mb-4">Stage Progression Breakdown</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stageProgressionData} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="var(--border)" />
                      <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: "currentColor" }} className="text-muted-foreground" />
                      <YAxis type="category" dataKey="transition" width={120} tick={{ fontSize: 12, fill: "currentColor" }} className="text-muted-foreground" />
                      <Tooltip
                        formatter={(value: any) => [`${value}%`, "Conversion Rate"]}
                        contentStyle={{
                          borderRadius: 8,
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          color: "var(--card-foreground)"
                        }}
                      />
                      <Bar dataKey="rate" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Funnel Trend Over Time */}
              <div className="bg-card rounded-lg border border-border p-5">
                <h3 className="text-base font-semibold text-foreground mb-4">Funnel Trend Over Time</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: "currentColor" }} className="text-muted-foreground" />
                      <YAxis tick={{ fontSize: 12, fill: "currentColor" }} className="text-muted-foreground" />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 8,
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          color: "var(--card-foreground)"
                        }}
                      />
                      <Legend wrapperStyle={{ color: "var(--foreground)" }} />
                      {funnelStages.map((stage: any) => (
                        <Area
                          key={stage.id}
                          type="monotone"
                          dataKey={stage.id}
                          stackId="1"
                          stroke={stage.color}
                          fill={stage.color}
                          fillOpacity={0.6}
                          name={stage.label}
                        />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Insights Panel */}
            <div className="bg-card rounded-lg border border-border p-5">
              <h3 className="text-base font-semibold text-foreground mb-4">Funnel Insights</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {insights.map((insight: Insight, index: number) => (
                  <div
                    key={index}
                    className={cn(
                      "p-4 rounded-lg border-l-4 transition-colors",
                      insight.type === "critical" && "bg-red-500/10 border-red-500 text-foreground",
                      insight.type === "warning" && "bg-amber-500/10 border-amber-500 text-foreground",
                      insight.type === "success" && "bg-emerald-500/10 border-emerald-500 text-foreground"
                    )}
                  >
                    <h4 className="text-sm font-semibold text-foreground mb-1">{insight.title}</h4>
                    <p className="text-xs text-muted-foreground mb-3">{insight.description}</p>
                    {insight.action && (
                      <button className={cn(
                        "text-xs font-medium hover:underline",
                        insight.type === "critical" && "text-red-600 dark:text-red-400",
                        insight.type === "warning" && "text-amber-600 dark:text-amber-400",
                        insight.type === "success" && "text-emerald-600 dark:text-emerald-400"
                      )}>
                        {insight.action} →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Collapsible Stage-Level Table */}
            <div className="bg-card rounded-lg border border-border">
              <button
                onClick={() => setTableExpanded(!tableExpanded)}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Clock size={18} className="text-muted-foreground" />
                  <span className="font-semibold text-foreground">Stage-Level Breakdown</span>
                  <span className="text-sm text-muted-foreground">({stageTableData.length} stages)</span>
                </div>
                {tableExpanded ? (
                  <ChevronUp size={20} className="text-muted-foreground" />
                ) : (
                  <ChevronDown size={20} className="text-muted-foreground" />
                )}
              </button>

              {tableExpanded && (
                <div className="border-t border-border">
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/40">
                        <tr>
                          <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stage</th>
                          <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Leads Entered</th>
                          <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Leads Exited</th>
                          <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Drop-Off %</th>
                          <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Avg Time in Stage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {stageTableData.map((row: any, index: number) => (
                          <tr key={index} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-4 text-sm font-medium text-foreground">{row.stage}</td>
                            <td className="px-5 py-4 text-sm text-muted-foreground text-right">{row.entered.toLocaleString()}</td>
                            <td className="px-5 py-4 text-sm text-muted-foreground text-right">{row.exited.toLocaleString()}</td>
                            <td className="px-5 py-4 text-right">
                              <span className={cn(
                                "text-sm font-medium",
                                row.dropOff > 30 ? "text-red-600 dark:text-red-400 font-semibold" : row.dropOff > 20 ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-muted-foreground"
                              )}>
                                {row.dropOff > 0 ? `${row.dropOff}%` : "—"}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-sm text-muted-foreground text-right font-medium">
                              {formatDuration(row.avgTime)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-border">
                    {stageTableData.map((row: any, index: number) => (
                      <div key={index} className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-foreground">{row.stage}</span>
                          <span className={cn(
                            "text-sm font-medium px-2 py-0.5 rounded",
                            row.dropOff > 30 ? "bg-red-500/10 text-red-600 dark:text-red-400" : row.dropOff > 20 ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "bg-muted text-muted-foreground"
                          )}>
                            {row.dropOff > 0 ? `${row.dropOff}% drop` : "—"}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div>
                            <p className="text-muted-foreground">Entered</p>
                            <p className="font-medium text-foreground">{row.entered.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Exited</p>
                            <p className="font-medium text-foreground">{row.exited.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Avg Time</p>
                            <p className="font-medium text-foreground">{formatDuration(row.avgTime)}</p>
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
