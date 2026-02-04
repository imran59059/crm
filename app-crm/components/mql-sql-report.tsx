import { useState, useEffect, useCallback } from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area,
} from "recharts"
import {
  Download,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  Users,
  Target,
  CheckCircle2,
  ArrowRight,
  Calendar,
  Filter,
  X,
  Check,
  Info,
  Lightbulb,
  AlertTriangle,
  XCircle,
  Loader2,
  RefreshCw,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { reportsApi } from "@/lib/api/reports"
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

const savedViews = ["Default View", "High SQL Focus", "Marketing Review", "Weekly Snapshot"]
const dateRanges = ["Last 7 Days", "Last 30 Days", "Last 90 Days", "This Quarter", "Custom"]
const campaigns = ["All Campaigns", "Q4 Push", "Product Launch", "Webinar Series", "Content Marketing"]

export function MqlSqlReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Last 30 Days")
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [campaign, setCampaign] = useState("All Campaigns")
  const [owner, setOwner] = useState("All Owners")
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [leadSources, setLeadSources] = useState<string[]>(["All Sources"])
  const [owners, setOwners] = useState<any[]>(["All Owners"])
  const [reportData, setReportData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setIsRefreshing(true)
      else setIsLoading(true)

      const [res, sourcesRes, ownersRes] = await Promise.all([
        reportsApi.getLeadsReport({
          type: 'mql-sql-summary',
          sources: selectedSources,
          owner: owner === 'All Owners' ? undefined : owner,
          dateRange
        }),
        reportsApi.getLeadsReport({ type: 'lead-sources' }),
        reportsApi.getLeadsReport({ type: 'lead-owners' })
      ])

      setReportData(res.data)
      if (sourcesRes.data) setLeadSources(["All Sources", ...sourcesRes.data])
      if (ownersRes.data) setOwners(["All Owners", ...ownersRes.data.map((o: any) => o.id)])
    } catch (error) {
      console.error("Failed to fetch MQL/SQL data:", error)
      toast.error("Failed to load report data")
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [selectedSources, owner, dateRange])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Extract data for UI
  const qualificationDistribution = reportData?.distribution || []
  const qualificationBySource = reportData?.sourceBreakdown || []
  const qualificationTrend = reportData?.trend || []
  const qualificationRules = reportData?.rules || []

  const tableData = qualificationBySource.map((s: any) => ({
    source: s.source,
    total: parseInt(s.total),
    mql: parseInt(s.mql),
    mqlRate: s.total > 0 ? ((s.mql / s.total) * 100).toFixed(1) : "0.0",
    sql: parseInt(s.sql),
    sqlRate: s.total > 0 ? ((s.sql / s.total) * 100).toFixed(1) : "0.0"
  }))

  const totalLeads = qualificationDistribution.reduce((sum: number, item: any) => sum + item.value, 0)
  const sqlCount = qualificationDistribution.find((d: any) => d.name === "SQL")?.value || 0
  const mqlCount = qualificationDistribution.find((d: any) => d.name === "MQL")?.value || 0
  const mqlToSqlConversion = (mqlCount + sqlCount) > 0 ? ((sqlCount / (mqlCount + sqlCount)) * 100).toFixed(1) : "0.0"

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

  const clearFilters = () => {
    setDateRange("Last 30 Days")
    setSelectedSources(["All Sources"])
    setCampaign("All Campaigns")
    setOwner("All Owners")
  }

  const hasActiveFilters = dateRange !== "Last 30 Days" ||
    !selectedSources.includes("All Sources") ||
    campaign !== "All Campaigns" ||
    owner !== "All Owners"

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          <p className="text-sm text-slate-500 font-medium">Loading qualification metrics...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 sm:py-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">MQL / SQL Qualification</h1>
            <p className="text-sm text-slate-500 mt-1">Automated lead scoring and qualification insights</p>
          </div>
          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 bg-transparent">
                  {currentView}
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
            <Button
              variant="outline"
              size="sm"
              className="gap-2 text-slate-500 h-9"
              onClick={() => fetchData(true)}
              disabled={isRefreshing}
            >
              <RefreshCw size={14} className={cn(isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button className="gap-2 h-9">
              <Download size={16} />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[160px]">
              <Calendar size={16} className="mr-2 text-slate-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dateRanges.map((range) => (
                <SelectItem key={range} value={range}>{range}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 bg-transparent">
                Lead Source
                {!selectedSources.includes("All Sources") && (
                  <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded">
                    {selectedSources.length}
                  </span>
                )}
                <ChevronDown size={16} />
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
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                    selectedSources.includes(source) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                  )}>
                    {selectedSources.includes(source) && <Check size={12} className="text-white" />}
                  </div>
                  {source}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Select value={campaign} onValueChange={setCampaign}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {campaigns.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {owners.map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
            </SelectContent>
          </Select>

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
          <span className="flex items-center gap-2">
            <Filter size={16} />
            Filters
          </span>
          {hasActiveFilters && (
            <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">
              Active
            </span>
          )}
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
                <label className="text-sm font-medium text-slate-700 mb-2 block">Lead Source</label>
                <div className="flex flex-wrap gap-2">
                  {leadSources.map((source) => (
                    <button
                      key={source}
                      onClick={() => toggleSource(source)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-colors",
                        selectedSources.includes(source)
                          ? "bg-blue-100 border-blue-300 text-blue-700"
                          : "bg-white border-slate-200 text-slate-600"
                      )}
                    >
                      {source}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">Campaign</label>
                <Select value={campaign} onValueChange={setCampaign}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {campaigns.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Evaluated</span>
              <div className="p-2 bg-slate-100 rounded-lg">
                <Users size={18} className="text-slate-600" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900">{totalLeads.toLocaleString()}</p>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp size={14} className="text-emerald-500" />
              <span className="text-sm text-emerald-600 font-medium">+12.5%</span>
              <span className="text-xs text-slate-400 ml-1">vs last period</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">MQL Count</span>
              <div className="p-2 bg-blue-100 rounded-lg">
                <Target size={18} className="text-blue-600" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900">{(mqlCount + sqlCount).toLocaleString()}</p>
            <p className="text-sm text-slate-500 mt-2">
              {((mqlCount + sqlCount) / totalLeads * 100).toFixed(1)}% of total leads
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">SQL Count</span>
              <div className="p-2 bg-emerald-100 rounded-lg">
                <CheckCircle2 size={18} className="text-emerald-600" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900">{sqlCount.toLocaleString()}</p>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp size={14} className="text-emerald-500" />
              <span className="text-sm text-emerald-600 font-medium">+8.2%</span>
              <span className="text-xs text-slate-400 ml-1">vs last period</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">MQL → SQL %</span>
              <div className="p-2 bg-violet-100 rounded-lg">
                <ArrowRight size={18} className="text-violet-600" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900">{mqlToSqlConversion}%</p>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp size={14} className="text-emerald-500" />
              <span className="text-sm text-emerald-600 font-medium">+3.4%</span>
              <span className="text-xs text-slate-400 ml-1">vs last period</span>
            </div>
          </div>
        </div>

        {/* Primary Visualization - MQL vs SQL Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">Lead Qualification Distribution</h3>
            <p className="text-xs text-slate-500 mb-6">Breakdown of leads by qualification status</p>

            <div className="flex flex-col md:flex-row items-center gap-8">
              {/* Donut Chart */}
              <div className="w-64 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={qualificationDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {qualificationDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload
                          return (
                            <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3">
                              <p className="font-medium text-slate-900">{data.name}</p>
                              <p className="text-sm text-slate-500">{data.description}</p>
                              <p className="text-lg font-semibold mt-1">{data.value.toLocaleString()} leads</p>
                              <p className="text-xs text-slate-400">{((data.value / totalLeads) * 100).toFixed(1)}%</p>
                            </div>
                          )
                        }
                        return null
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legend */}
              <div className="flex-1 space-y-3 w-full md:w-auto">
                {qualificationDistribution.map((item) => (
                  <div
                    key={item.name}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg",
                      item.name === "SQL" ? "bg-emerald-50" :
                        item.name === "MQL" ? "bg-blue-50" : "bg-slate-50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: item.color }} />
                      <div>
                        <p className={cn(
                          "text-sm font-medium",
                          item.name === "SQL" ? "text-emerald-800" :
                            item.name === "MQL" ? "text-blue-800" : "text-slate-700"
                        )}>
                          {item.name}
                        </p>
                        <p className={cn(
                          "text-xs",
                          item.name === "SQL" ? "text-emerald-600" :
                            item.name === "MQL" ? "text-blue-600" : "text-slate-500"
                        )}>
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={cn(
                        "text-lg font-semibold",
                        item.name === "SQL" ? "text-emerald-700" :
                          item.name === "MQL" ? "text-blue-700" : "text-slate-600"
                      )}>
                        {item.value.toLocaleString()}
                      </p>
                      <p className={cn(
                        "text-xs",
                        item.name === "SQL" ? "text-emerald-600" :
                          item.name === "MQL" ? "text-blue-600" : "text-slate-500"
                      )}>
                        {((item.value / totalLeads) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Insights Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb size={18} className="text-amber-500" />
              <h3 className="text-sm font-semibold text-slate-900">Key Insights</h3>
            </div>
            <div className="space-y-3">
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
                <p className="text-sm font-medium text-emerald-800">Referrals have highest SQL rate</p>
                <p className="text-xs text-emerald-600 mt-1">62.9% of referral leads become SQL - nearly 2x the average</p>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg">
                <p className="text-sm font-medium text-amber-800">Paid Ads generating low-quality leads</p>
                <p className="text-xs text-amber-600 mt-1">Only 9.9% of ad leads qualify as SQL. Review targeting criteria.</p>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                <p className="text-sm font-medium text-blue-800">Timeline qualification lagging</p>
                <p className="text-xs text-blue-600 mt-1">Only 58% pass timeline rule. Consider earlier timeline discussion.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Visualizations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Qualification by Source */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">Qualification by Source</h3>
            <p className="text-xs text-slate-500 mb-4">MQL and SQL distribution across lead sources</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={qualificationBySource} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis type="category" dataKey="source" tick={{ fontSize: 12 }} stroke="#94a3b8" width={80} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3">
                            <p className="font-medium text-slate-900">{label}</p>
                            {payload.map((p, i) => (
                              <p key={i} className="text-sm" style={{ color: p.color }}>
                                {p.name}: {p.value}
                              </p>
                            ))}
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Bar dataKey="mql" name="MQL" fill="#3b82f6" radius={[0, 0, 0, 0]} stackId="stack" />
                  <Bar dataKey="sql" name="SQL" fill="#10b981" radius={[0, 4, 4, 0]} stackId="stack" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-blue-500" />
                <span className="text-xs text-slate-600">MQL</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-emerald-500" />
                <span className="text-xs text-slate-600">SQL</span>
              </div>
            </div>
          </div>

          {/* Qualification Trend */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">Qualification Trend</h3>
            <p className="text-xs text-slate-500 mb-4">Weekly MQL and SQL volumes over time</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={qualificationTrend}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3">
                            <p className="font-medium text-slate-900">{label}</p>
                            {payload.map((p, i) => (
                              <p key={i} className="text-sm" style={{ color: p.color }}>
                                {p.name}: {p.value}
                              </p>
                            ))}
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="unqualified"
                    name="Unqualified"
                    stackId="1"
                    stroke="#cbd5e1"
                    fill="#e2e8f0"
                  />
                  <Area
                    type="monotone"
                    dataKey="mql"
                    name="MQL"
                    stackId="1"
                    stroke="#3b82f6"
                    fill="#93c5fd"
                  />
                  <Area
                    type="monotone"
                    dataKey="sql"
                    name="SQL"
                    stackId="1"
                    stroke="#10b981"
                    fill="#6ee7b7"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-slate-300" />
                <span className="text-xs text-slate-600">Unqualified</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-blue-400" />
                <span className="text-xs text-slate-600">MQL</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-emerald-400" />
                <span className="text-xs text-slate-600">SQL</span>
              </div>
            </div>
          </div>
        </div>

        {/* Qualification Rules Summary */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Qualification Rules</h3>
            <Info size={14} className="text-slate-400" />
            <span className="text-xs text-slate-400">(Read-only view)</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Rule</th>
                  <th className="text-center py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">MQL Weight</th>
                  <th className="text-center py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">SQL Required</th>
                  <th className="text-right py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Pass Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {qualificationRules.map((rule) => (
                  <tr key={rule.rule} className="hover:bg-slate-50">
                    <td className="py-3 text-sm text-slate-700">{rule.rule}</td>
                    <td className="py-3 text-center">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                        {rule.mqlWeight}%
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      {rule.sqlRequired ? (
                        <CheckCircle2 size={16} className="inline text-emerald-500" />
                      ) : (
                        <XCircle size={16} className="inline text-slate-300" />
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              rule.passRate >= 75 ? "bg-emerald-500" :
                                rule.passRate >= 60 ? "bg-blue-500" : "bg-amber-500"
                            )}
                            style={{ width: `${rule.passRate}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-slate-600 w-10 text-right">
                          {rule.passRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Collapsible Data Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors"
          >
            <h3 className="text-sm font-semibold text-slate-900">Qualification by Source - Detailed</h3>
            {tableExpanded ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200 overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Source</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Total</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">MQL</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">MQL %</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">SQL</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">SQL %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tableData.map((row) => (
                    <tr key={row.source} className="hover:bg-slate-50">
                      <td className="px-5 py-4 text-sm font-medium text-slate-900">{row.source}</td>
                      <td className="px-5 py-4 text-sm text-slate-600 text-right">{row.total}</td>
                      <td className="px-5 py-4 text-sm text-slate-600 text-right">{row.mql}</td>
                      <td className="px-5 py-4 text-sm text-slate-600 text-right">{row.mqlRate}%</td>
                      <td className="px-5 py-4 text-sm text-slate-600 text-right">{row.sql}</td>
                      <td className="px-5 py-4 text-right">
                        <span className={cn(
                          "text-sm font-medium",
                          row.sqlRate >= 30 ? "text-emerald-600" :
                            row.sqlRate >= 20 ? "text-blue-600" : "text-amber-600"
                        )}>
                          {row.sqlRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 font-medium">
                  <tr>
                    <td className="px-5 py-3 text-sm text-slate-900">Total</td>
                    <td className="px-5 py-3 text-sm text-slate-900 text-right">{tableData.reduce((sum, r) => sum + r.total, 0)}</td>
                    <td className="px-5 py-3 text-sm text-slate-900 text-right">{tableData.reduce((sum, r) => sum + r.mql, 0)}</td>
                    <td className="px-5 py-3 text-sm text-slate-900 text-right">-</td>
                    <td className="px-5 py-3 text-sm text-slate-900 text-right">{tableData.reduce((sum, r) => sum + r.sql, 0)}</td>
                    <td className="px-5 py-3 text-sm text-slate-900 text-right">-</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
