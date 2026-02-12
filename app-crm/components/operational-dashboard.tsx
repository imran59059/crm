import { useState, useEffect, useCallback } from "react"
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
  Loader2,
  RefreshCw,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { reportsApi } from "@/lib/api/reports"
import { toast } from "sonner"

const savedViews = ["Default View", "Today Focus", "Weekly Summary", "Pipeline Health"]
const campaigns = ["All Campaigns", "Q1 Outreach", "Product Launch", "Webinar Series", "Newsletter"]

export function OperationalDashboard() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Today")
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [selectedCampaign, setSelectedCampaign] = useState("All Campaigns")
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [leadSources, setLeadSources] = useState<string[]>(["All Sources"])
  const [data, setData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setIsRefreshing(true)
      else setIsLoading(true)

      const [summaryRes, sourcesRes] = await Promise.all([
        reportsApi.getLeadsReport({
          type: 'operational-summary',
          sources: selectedSources,
          dateRange: dateRange as any,
        }),
        reportsApi.getLeadsReport({ type: 'lead-sources' })
      ])

      setData(summaryRes.data)
      if (sourcesRes.data) {
        setLeadSources(["All Sources", ...sourcesRes.data])
      }
    } catch (error) {
      console.error("Failed to fetch operational data:", error)
      toast.error("Failed to load dashboard data")
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [selectedSources, dateRange])

  useEffect(() => {
    fetchData()
  }, [fetchData])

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

  // Calculate formatted data for UI
  const kpis = data?.kpis || {}
  const trend = data?.trend || []
  const statusBreakdown = data?.statusBreakdown || []

  const volumeData = {
    today: parseInt(kpis.today || 0),
    todayChange: kpis.yesterday > 0 ? Math.round(((kpis.today - kpis.yesterday) / kpis.yesterday) * 100) : 0,
    week: parseInt(kpis.week || 0),
    weekChange: kpis.last_week > 0 ? Math.round(((kpis.week - kpis.last_week) / kpis.last_week) * 100) : 0,
    month: parseInt(kpis.month || 0),
    monthChange: kpis.last_month > 0 ? Math.round(((kpis.month - kpis.last_month) / kpis.last_month) * 100) : 0,
  }

  const statusOverview = {
    open: {
      total: statusBreakdown.filter((s: any) => s.category !== 'CONVERTED' && s.category !== 'DISQUALIFIED').reduce((acc: number, s: any) => acc + parseInt(s.count), 0),
      breakdown: statusBreakdown
        .filter((s: any) => s.category !== 'CONVERTED' && s.category !== 'DISQUALIFIED')
        .map((s: any) => ({
          status: s.status,
          count: parseInt(s.count),
          color: s.color || '#3b82f6'
        }))
    },
    closed: {
      total: statusBreakdown.filter((s: any) => s.category === 'CONVERTED' || s.category === 'DISQUALIFIED').reduce((acc: number, s: any) => acc + parseInt(s.count), 0),
      breakdown: statusBreakdown
        .filter((s: any) => s.category === 'CONVERTED' || s.category === 'DISQUALIFIED')
        .map((s: any) => ({
          status: s.status,
          count: parseInt(s.count),
          color: s.color || '#94a3b8'
        }))
    }
  }

  const openLeadsBreakdown = statusOverview.open.breakdown.map((s: any) => ({
    status: s.status,
    count: s.count,
    percent: statusOverview.open.total > 0 ? Math.round((s.count / statusOverview.open.total) * 100) : 0,
    color: s.color
  }))

  const maxInflow = Math.max(...trend.map((d: any) => parseInt(d.leads)), 1)
  const totalOpenClosed = statusOverview.open.total + statusOverview.closed.total
  const openPercent = totalOpenClosed > 0 ? ((statusOverview.open.total / totalOpenClosed) * 100).toFixed(1) : "0.0"
  const closedPercent = totalOpenClosed > 0 ? ((statusOverview.closed.total / totalOpenClosed) * 100).toFixed(1) : "0.0"

  // Simple automated insights
  const insights = [
    {
      type: volumeData.todayChange >= 0 ? "positive" : "warning",
      title: `Leads ${volumeData.todayChange >= 0 ? 'up' : 'down'} ${Math.abs(volumeData.todayChange)}%`,
      description: `Today's lead inflow is ${Math.abs(volumeData.todayChange)}% ${volumeData.todayChange >= 0 ? 'higher' : 'lower'} than yesterday.`,
    },
    statusOverview.open.total > 10 ? {
      type: "info",
      title: "Pipeline Status Concentration",
      description: `${openLeadsBreakdown[0]?.status || 'Active'} stage has ${openLeadsBreakdown[0]?.percent || 0}% of open leads.`,
    } : null,
    statusOverview.closed.total > 0 ? {
      type: "positive",
      title: "Conversion Snapshot",
      description: `You have ${statusOverview.closed.total} total closed leads in the system.`,
    } : null,
  ].filter(Boolean) as any[]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          <p className="text-sm text-slate-500 font-medium">Loading operational snapshot...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">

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

          <div className="ml-auto">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-slate-500"
              onClick={() => fetchData(true)}
              disabled={isRefreshing}
            >
              <RefreshCw size={14} className={cn(isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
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
                d={`M 0 225 ${trend
                  .map((d: any, i: number) => {
                    const x = (i / (trend.length - 1)) * 800
                    const y = 225 - (parseInt(d.leads) / maxInflow) * 180
                    return `L ${x} ${y}`
                  })
                  .join(" ")} L 800 225 Z`}
                fill="url(#areaGradient)"
              />

              {/* Line */}
              <path
                d={`M ${trend
                  .map((d: any, i: number) => {
                    const x = (i / (trend.length - 1)) * 800
                    const y = 225 - (parseInt(d.leads) / maxInflow) * 180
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
              {trend.map((d: any, i: number) => {
                const x = (i / (trend.length - 1)) * 800
                const y = 225 - (parseInt(d.leads) / maxInflow) * 180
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
              {trend.map((d: any, i: number) => (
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
                  {statusOverview.open.breakdown.map((item: any) => (
                    <div key={item.status} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-600 truncate max-w-[80px]">{item.status}</span>
                      <span className="text-slate-900 font-medium ml-auto">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-sm">
                <p className="text-slate-500 mb-1">Closed includes:</p>
                <div className="space-y-1">
                  {statusOverview.closed.breakdown.map((item: any) => (
                    <div key={item.status} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-600 truncate max-w-[80px]">{item.status}</span>
                      <span className="text-slate-900 font-medium ml-auto">{item.count}</span>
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
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${item.percent}%`,
                        backgroundColor: item.color || '#3b82f6'
                      }}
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
