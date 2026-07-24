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
  Loader2,
} from "lucide-react"
import { useEffect } from "react"
import { reportsApi } from "@/lib/api/reports"
import { pipelinesApi } from "@/lib/api/deals"
import { usersApi } from "@/lib/api/users"
import { toast } from "sonner"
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
// Saved views
const savedViews = ["Default View", "Marketing View", "Sales View", "Monthly Review"]

export function DealFunnelReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [owner, setOwner] = useState("All Owners")
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [loading, setLoading] = useState(true)
  const [funnelStages, setFunnelStages] = useState<any[]>([])
  const [pipelines, setPipelines] = useState<any[]>([])
  const [availableOwners, setAvailableOwners] = useState<any[]>([])
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>("")
  const [totalDealsFromApi, setTotalDealsFromApi] = useState(0)

  // Fetch initial data
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [pipelinesRes, usersRes] = await Promise.all([
          pipelinesApi.getAll(),
          usersApi.getAll()
        ])

        setPipelines(pipelinesRes.data)
        setAvailableOwners(usersRes.data)

        if (pipelinesRes.data.length > 0) {
          const defaultPipeline = pipelinesRes.data.find((p: any) => p.is_default) || pipelinesRes.data[0]
          setSelectedPipelineId(defaultPipeline.id)
        }
      } catch (error) {
        toast.error("Failed to load filter options")
      }
    }
    fetchInitialData()
  }, [])

  // Fetch report data when filters change
  useEffect(() => {
    if (!selectedPipelineId) return

    const fetchReport = async () => {
      setLoading(true)
      try {
        const res = await reportsApi.getSalesReport({
          type: 'deal-funnel' as any,
          pipelineId: selectedPipelineId,
          dateRange,
          owner: owner !== 'All Owners' ? owner : undefined
        })
        const sortedStages = (res.data.stages || []).sort((a: any, b: any) => {
          if (b.count !== a.count) return b.count - a.count;
          return a.position - b.position;
        });
        setFunnelStages(sortedStages)
        setTotalDealsFromApi(res.data.totalDeals || 0)
      } catch (error) {
        toast.error("Failed to fetch funnel data")
      } finally {
        setLoading(false)
      }
    }
    fetchReport()
  }, [selectedPipelineId, dateRange, owner])

  // Calculate KPIs
  const totalDeals = totalDealsFromApi
  const wonDeals = funnelStages.find(s => s.category === "Closed Won")?.count || 0
  const lostDeals = funnelStages.find(s => s.category === "Closed Lost")?.count || 0

  const winRate = totalDeals > 0 ? ((wonDeals / totalDeals) * 100).toFixed(1) : "0.0"
  const lossRate = totalDeals > 0 ? ((lostDeals / totalDeals) * 100).toFixed(1) : "0.0"

  // Calculate funnel widths
  const maxCount = Math.max(...funnelStages.map(s => s.count), 1)

  // Table data based on funnel stages
  const stageTableData = funnelStages.map((stage, index) => {
    const prevStage = index > 0 ? funnelStages[index - 1] : null
    const dropOff = prevStage && prevStage.count > 0
      ? (((prevStage.count - stage.count) / prevStage.count) * 100).toFixed(1)
      : "0.0"

    return {
      stage: stage.label,
      entered: stage.count,
      exited: index < funnelStages.length - 1 ? funnelStages[index + 1].count : stage.count,
      dropOff: parseFloat(dropOff),
      avgTime: stage.avgTime || "0d"
    }
  })

  // Find largest drop-off stage
  const dropOffs = [...stageTableData].filter(s => s.dropOff > 0).sort((a, b) => b.dropOff - a.dropOff)
  const largestDropOff = dropOffs[0]?.stage || "N/A"

  // Generate dynamic insights
  const dynamicInsights: { type: 'critical' | 'warning' | 'success', title: string, description: string, action?: string }[] = [];

  if (dropOffs.length > 0 && dropOffs[0].dropOff > 20) {
    dynamicInsights.push({
      type: "critical",
      title: `High drop-off at ${dropOffs[0].stage}`,
      description: `You're losing ${dropOffs[0].dropOff}% of deals at this stage. Consider reviewing your qualification process.`,
      action: "Review qualification criteria",
    });
  }

  const winRateNum = parseFloat(winRate);
  if (winRateNum < 15 && totalDeals > 5) {
    dynamicInsights.push({
      type: "warning",
      title: "Win rate is below target",
      description: `Your overall win rate is ${winRate}%. Improving sales collaterals might help conversion.`,
      action: "Review sales material",
    });
  } else if (winRateNum >= 15 && totalDeals > 0) {
    dynamicInsights.push({
      type: "success",
      title: "Healthy Conversion Rate",
      description: `Your win rate of ${winRate}% is looking good. Maintain this momentum.`,
    });
  }

  if (totalDeals < 5 && !loading) {
    dynamicInsights.push({
      type: "warning",
      title: "Low Deal Volume",
      description: "Increase prospecting efforts to fill the top of your funnel.",
      action: "Start prospecting",
    });
  }

  // Mock trend data (real implementation would fetch 'deal-funnel-trend')
  const trendData = [
    { month: "Jan", open: 28, won: 21, lost: 8 },
    { month: "Feb", open: 29, won: 22, lost: 10 },
    { month: "Mar", open: 31, won: 23, lost: 11 },
    { month: "Apr", open: 30, won: 23, lost: 10 },
    { month: "May", open: 31, won: 24, lost: 12 },
    { month: "Jun", open: funnelStages.find(s => s.category === 'Open')?.count || 0, won: wonDeals, lost: lostDeals },
  ]

  // Stage progression data for bar chart
  const stageProgressionData = funnelStages.slice(0, -1).map((stage, index) => {
    const nextStage = funnelStages[index + 1]
    const rate = stage.count > 0 ? (nextStage.count / stage.count) * 100 : 0
    return {
      transition: `${stage.label} → ${nextStage.label}`,
      rate: parseFloat(rate.toFixed(1)),
      deals: nextStage.count
    }
  })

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
            <SelectContent className="bg-card border-border text-card-foreground">
              <SelectItem value="Last 7 Days">Last 7 Days</SelectItem>
              <SelectItem value="Last 30 Days">Last 30 Days</SelectItem>
              <SelectItem value="Last 90 Days">Last 90 Days</SelectItem>
              <SelectItem value="This Year">This Year</SelectItem>
              <SelectItem value="Custom">Custom Range</SelectItem>
            </SelectContent>
          </Select>

          {/* Owner */}
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="w-[180px] bg-background border-border text-foreground">
              <Users size={14} className="mr-2 text-muted-foreground" />
              <SelectValue placeholder="All Owners" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-card-foreground">
              <SelectItem value="All Owners">All Owners</SelectItem>
              {availableOwners.map((o) => (
                <SelectItem key={o.id} value={`${o.first_name} ${o.last_name}`}>
                  {o.first_name} {o.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status */}
          <Select value={selectedPipelineId} onValueChange={setSelectedPipelineId}>
            <SelectTrigger className="w-[180px] bg-background border-border text-foreground">
              <SelectValue placeholder="Select Pipeline" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-card-foreground">
              {pipelines.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear Filters */}
          {(dateRange !== "Last 30 Days" || owner !== "All Owners") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDateRange("Last 30 Days")
                setOwner("All Owners")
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
              <Button variant="ghost" size="sm" onClick={() => setMobileFiltersOpen(false)}>
                <X size={20} className="text-muted-foreground" />
              </Button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Date Range</label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-card-foreground">
                    <SelectItem value="Last 7 Days">Last 7 Days</SelectItem>
                    <SelectItem value="Last 30 Days">Last 30 Days</SelectItem>
                    <SelectItem value="Last 90 Days">Last 90 Days</SelectItem>
                    <SelectItem value="This Year">This Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Owner</label>
                <Select value={owner} onValueChange={setOwner}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground">
                    <SelectValue placeholder="All Owners" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-card-foreground">
                    <SelectItem value="All Owners">All Owners</SelectItem>
                    {availableOwners.map((o) => (
                      <SelectItem key={o.id} value={`${o.first_name} ${o.last_name}`}>{o.first_name} {o.last_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Pipeline</label>
                <Select value={selectedPipelineId} onValueChange={setSelectedPipelineId}>
                  <SelectTrigger className="w-full bg-background border-border text-foreground">
                    <SelectValue placeholder="Select Pipeline" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-card-foreground">
                    {pipelines.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full mt-4 bg-primary text-primary-foreground" onClick={() => setMobileFiltersOpen(false)}>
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
          {/* Total Deals */}
          <div className="bg-card rounded-lg border border-border p-4 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Deals Entered</p>
                <p className="text-2xl font-semibold text-foreground mt-1">{totalDeals.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp size={14} className="text-emerald-500" />
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">+12.4%</span>
                  <span className="text-xs text-muted-foreground/70">vs last period</span>
                </div>
              </div>
              <div className="p-2 bg-muted rounded-lg">
                <Users size={20} className="text-muted-foreground" />
              </div>
            </div>
          </div>

          {/* Win Rate */}
          <div className="bg-card rounded-lg border border-border p-4 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overall Win Rate</p>
                <p className="text-2xl font-semibold text-foreground mt-1">{winRate}%</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp size={14} className="text-emerald-500" />
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">+2.1%</span>
                  <span className="text-xs text-muted-foreground/70">vs last period</span>
                </div>
              </div>
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <UserCheck size={20} className="text-emerald-500" />
              </div>
            </div>
          </div>

          {/* Loss Rate */}
          <div className="bg-card rounded-lg border border-border p-4 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overall Loss Rate</p>
                <p className="text-2xl font-semibold text-foreground mt-1">{lossRate}%</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingDown size={14} className="text-amber-500" />
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">+0.8%</span>
                  <span className="text-xs text-muted-foreground/70">vs last period</span>
                </div>
              </div>
              <div className="p-2 bg-red-500/10 rounded-lg">
                <TrendingDown size={20} className="text-red-500" />
              </div>
            </div>
          </div>

          {/* Largest Drop-Off Stage */}
          <div className="bg-card rounded-lg border border-border p-4 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Largest Drop-Off Stage</p>
                <p className="text-2xl font-semibold text-foreground mt-1">{largestDropOff}</p>
                <div className="flex items-center gap-1 mt-2">
                  <span className="text-xs text-muted-foreground">{dropOffs[0]?.dropOff}% drop-off rate</span>
                </div>
              </div>
              <div className="p-2 bg-amber-500/10 rounded-lg">
                <AlertTriangle size={20} className="text-amber-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Primary Visualization - Deal Lifecycle Funnel */}
        <div className="bg-card rounded-lg border border-border p-5 shadow-xs">
          <h3 className="text-base font-semibold text-foreground mb-6">Deal Lifecycle Funnel</h3>

          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Loading funnel data...</p>
            </div>
          ) : funnelStages.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center gap-2">
              <AlertTriangle className="h-8 w-8 text-amber-500" />
              <p className="text-sm font-medium text-foreground">No data found</p>
              <p className="text-xs text-muted-foreground text-center max-w-xs">There are no deals in this pipeline for the selected period.</p>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-1">
              {funnelStages.map((stage, index) => {
                const widthPercent = (stage.count / maxCount) * 100
                const nextStage = index < funnelStages.length - 1 ? funnelStages[index + 1] : null
                const dropOff = nextStage && stage.count > 0
                  ? (((stage.count - nextStage.count) / stage.count) * 100).toFixed(1)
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
                        <p className="text-sm font-semibold text-foreground">
                          {funnelStages[0]?.count > 0 ? ((stage.count / funnelStages[0].count) * 100).toFixed(1) : "0.0"}%
                        </p>
                        <p className="text-xs text-muted-foreground">of total</p>
                      </div>
                    </div>

                    {/* Drop-off indicator - shown below the stage if there's a next stage */}
                    {dropOff !== null && (
                      <div className="flex items-center justify-center py-2">
                        <div className="flex items-center gap-2 px-3 py-1 bg-muted/50 border border-border rounded-full">
                          <ArrowDown size={12} className="text-muted-foreground" />
                          <span className={cn(
                            "text-xs font-medium",
                            Number(dropOff) > 0 ? "text-red-500" : "text-muted-foreground"
                          )}>
                            {Number(dropOff) > 0 ? `-${dropOff}%` : "0%"}
                          </span>
                          <span className="text-xs text-muted-foreground">drop-off</span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Funnel Summary */}
          {!loading && funnelStages.length > 0 && (
            <div className="mt-6 pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-center gap-6 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Overall Win Rate</p>
                <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{winRate}%</p>
              </div>
              <div className="hidden sm:block w-px h-10 bg-border" />
              <div>
                <p className="text-sm text-muted-foreground">Total Won</p>
                <p className="text-2xl font-semibold text-foreground">{wonDeals.toLocaleString()}</p>
              </div>
            </div>
          )}
        </div>

        {/* Secondary Visualizations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Stage Progression Breakdown */}
          <div className="bg-card rounded-lg border border-border p-5 shadow-xs">
            <h3 className="text-base font-semibold text-foreground mb-4">Stage Progression Breakdown</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageProgressionData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={true} vertical={false} />
                  <XAxis type="number" domain={[0, 100]} stroke="var(--border)" tick={{ fontSize: 12, fill: "currentColor" }} className="text-muted-foreground" tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="transition" width={120} stroke="var(--border)" tick={{ fontSize: 12, fill: "currentColor" }} className="text-foreground font-medium" />
                  <Tooltip
                    formatter={(value: number) => [`${value}%`, "Conversion Rate"]}
                    contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--card-foreground)" }}
                  />
                  <Bar dataKey="rate" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Funnel Trend Over Time */}
          <div className="bg-card rounded-lg border border-border p-5 shadow-xs">
            <h3 className="text-base font-semibold text-foreground mb-4">Funnel Trend Over Time</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--border)" tick={{ fontSize: 12, fill: "currentColor" }} className="text-muted-foreground" />
                  <YAxis stroke="var(--border)" tick={{ fontSize: 12, fill: "currentColor" }} className="text-muted-foreground" />
                  <Tooltip contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--card-foreground)" }} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area type="monotone" dataKey="open" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} name="Open" />
                  <Area type="monotone" dataKey="won" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.6} name="Won" />
                  <Area type="monotone" dataKey="lost" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} name="Lost" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Insights Panel */}
        <div className="bg-card rounded-lg border border-border p-5 shadow-xs">
          <h3 className="text-base font-semibold text-foreground mb-4">Funnel Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {dynamicInsights.map((insight: any, index) => (
              <div
                key={index}
                className={cn(
                  "p-4 rounded-lg border-l-4 transition-colors",
                  insight.type === "critical" && "bg-red-500/10 border-red-500 text-foreground",
                  insight.type === "warning" && "bg-amber-500/10 border-amber-500 text-foreground",
                  insight.type === "success" && "bg-emerald-500/10 border-emerald-500 text-foreground"
                )}
              >
                <h4
                  className={cn(
                    "text-sm font-semibold mb-1",
                    insight.type === "critical" && "text-red-800 dark:text-red-300",
                    insight.type === "warning" && "text-amber-800 dark:text-amber-300",
                    insight.type === "success" && "text-emerald-800 dark:text-emerald-300"
                  )}
                >
                  {insight.title}
                </h4>
                <p className="text-xs text-muted-foreground mb-3">{insight.description}</p>
                {insight.action && (
                  <button className={cn(
                    "text-xs font-medium transition-colors",
                    insight.type === "critical" && "text-red-600 hover:text-red-700 dark:text-red-400",
                    insight.type === "warning" && "text-amber-600 hover:text-amber-700 dark:text-amber-400",
                    insight.type === "success" && "text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                  )}>
                    {insight.action} →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Collapsible Stage-Level Table */}
        <div className="bg-card rounded-lg border border-border shadow-xs">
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
                  <thead className="bg-muted/40 border-b border-border">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stage</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Deals Entered</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Deals Exited</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Drop-Off %</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Avg Time in Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {stageTableData.map((row, index) => (
                      <tr key={index} className="hover:bg-muted/30 transition-colors">
                        <td className="px-5 py-4 text-sm font-medium text-foreground">{row.stage}</td>
                        <td className="px-5 py-4 text-sm text-muted-foreground text-right">{row.entered.toLocaleString()}</td>
                        <td className="px-5 py-4 text-sm text-muted-foreground text-right">{row.exited.toLocaleString()}</td>
                        <td className="px-5 py-4 text-right">
                          <span className={cn(
                            "text-sm font-medium",
                            row.dropOff > 30 ? "text-red-600 dark:text-red-400" : row.dropOff > 20 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
                          )}>
                            {row.dropOff > 0 ? `${row.dropOff}%` : "—"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-muted-foreground text-right">{row.avgTime}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-border">
                {stageTableData.map((row, index) => (
                  <div key={index} className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-foreground">{row.stage}</span>
                      <span className={cn(
                        "text-sm font-medium px-2 py-0.5 rounded",
                        row.dropOff > 30 ? "bg-red-500/20 text-red-600 dark:text-red-400" : row.dropOff > 20 ? "bg-amber-500/20 text-amber-600 dark:text-amber-400" : "bg-muted text-muted-foreground"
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
                        <p className="font-medium text-foreground">{row.avgTime}</p>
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
