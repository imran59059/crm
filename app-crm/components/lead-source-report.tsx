"use client"

import { useState, useEffect, useMemo } from "react"
import {
  Users,
  Target,
  TrendingUp,
  Award,
  Download,
  ChevronDown,
  ChevronUp,
  Check,
  Calendar,
  X,
  Lightbulb,
  AlertTriangle,
  Info,
  Loader2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { reportsApi } from "@/lib/api/reports"
import { toast } from "sonner"

// ============================================
// CONFIG
// ============================================

const sourceColors: Record<string, string> = {
  "Email": "#3b82f6",
  "LinkedIn": "#0077b5",
  "Website": "#10b981",
  "Paid Ads": "#f59e0b",
  "Referral": "#8b5cf6",
  "Social Media": "#ec4899",
  "Other": "#64748b",
}

const savedViews = ["Default View", "Marketing ROI", "Q4 Analysis", "Executive Summary"]
const dateOptions = ["All Time", "Last 7 Days", "Last 30 Days", "Last 90 Days", "This Quarter", "This Year"]
const sourceOptions = ["All Sources", "Email", "LinkedIn", "Website", "Paid Ads", "Referral"]
const campaignOptions = ["All Campaigns", "Spring Launch", "Summer Sale", "Q4 Push", "Brand Awareness"]
const ownerOptions = ["All Owners", "John Smith", "Sarah Johnson", "Mike Chen", "Emily Davis"]

export function LeadSourceReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("All Time")
  const [selectedSources, setSelectedSources] = useState<string[]>(["All Sources"])
  const [campaign, setCampaign] = useState("All Campaigns")
  const [owner, setOwner] = useState("All Owners")
  const [chartMode, setChartMode] = useState<"total" | "qualified" | "converted">("total")
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [loading, setLoading] = useState(true)
  const [sourceData, setSourceData] = useState<any[]>([])
  const [trendData, setTrendData] = useState<any[]>([])
  const getDateParams = (range: string) => {
    const end = new Date();
    let start = new Date();

    switch (range) {
      case "Last 7 Days":
        start.setDate(end.getDate() - 7);
        break;
      case "Last 30 Days":
        start.setDate(end.getDate() - 30);
        break;
      case "Last 90 Days":
        start.setDate(end.getDate() - 90);
        break;
      case "This Quarter":
        const quarterMonth = Math.floor(end.getMonth() / 3) * 3;
        start = new Date(end.getFullYear(), quarterMonth, 1);
        break;
      case "This Year":
        start = new Date(end.getFullYear(), 0, 1);
        break;
      default:
        return {}; // All time
    }
    return {
      startDate: start.toISOString(),
      endDate: end.toISOString()
    };
  };

  useEffect(() => {
    fetchData()
  }, [dateRange])

  const fetchData = async () => {
    try {
      setLoading(true)
      const dateParams = getDateParams(dateRange);

      // Fetch Source Performance
      const performanceRes = await reportsApi.getLeadsReport({
        type: 'source-performance',
        ...dateParams
      })
      if (performanceRes.success) {
        const mappedData = performanceRes.data.map((item: any) => ({
          source: item.source || 'Unknown',
          leads: parseInt(item.total_leads) || 0,
          qualified: parseInt(item.qualified_leads) || 0,
          converted: parseInt(item.converted_leads) || 0,
          opportunities: parseInt(item.converted_leads) || 0
        }))
        setSourceData(mappedData)
      }

      // Fetch Trend Data
      const trendRes = await reportsApi.getLeadsReport({
        type: 'trend',
        ...dateParams
      })
      if (trendRes.success) {
        // Transform grouped data: [{date, source, count}] -> [{month, Source1, Source2, Total}]
        const groupedMap = new Map()

        trendRes.data.forEach((item: any) => {
          const dateKey = new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          if (!groupedMap.has(dateKey)) {
            groupedMap.set(dateKey, { month: dateKey, Total: 0 })
          }
          const entry = groupedMap.get(dateKey)
          const count = parseInt(item.count) || 0
          const source = item.source || 'Unknown'

          entry[source] = (entry[source] || 0) + count
          entry.Total += count
        })

        setTrendData(Array.from(groupedMap.values()))
      }
    } catch (error) {
      console.error("Failed to fetch report data:", error)
      toast.error("Failed to load report data")
    } finally {
      setLoading(false)
    }
  }

  // ============================================
  // CALCULATIONS
  // ============================================

  const { totalLeads, totalQualified, totalConverted, qualifiedRate, conversionRate, bestSource } = useMemo(() => {
    const totalLeads = sourceData.reduce((sum, d) => sum + d.leads, 0)
    const totalQualified = sourceData.reduce((sum, d) => sum + d.qualified, 0)
    const totalConverted = sourceData.reduce((sum, d) => sum + d.converted, 0)
    const qualifiedRate = totalLeads > 0 ? ((totalQualified / totalLeads) * 100).toFixed(1) : "0.0"
    const conversionRate = totalLeads > 0 ? ((totalConverted / totalLeads) * 100).toFixed(1) : "0.0"

    const bestSource = sourceData.length > 0 ? sourceData.reduce((best, current) => {
      const currentRate = current.leads > 0 ? (current.converted / current.leads) * 100 : 0
      const bestRate = best.leads > 0 ? (best.converted / best.leads) * 100 : 0
      return currentRate > bestRate ? current : best
    }) : { source: "N/A", converted: 0, leads: 0 }

    return { totalLeads, totalQualified, totalConverted, qualifiedRate, conversionRate, bestSource }
  }, [sourceData])

  const getChartValue = (item: any) => {
    switch (chartMode) {
      case "qualified": return item.qualified
      case "converted": return item.converted
      default: return item.leads
    }
  }

  const maxChartValue = useMemo(() => {
    const values = sourceData.map(getChartValue)
    const max = values.length > 0 ? Math.max(...values) : 0
    return max === 0 ? 1 : max // Avoid division by zero
  }, [sourceData, chartMode])

  const pieTotal = useMemo(() =>
    sourceData.reduce((sum, d) => sum + getChartValue(d), 0) || 1 // Avoid division by zero
    , [sourceData, chartMode])

  const hasActiveFilters =
    dateRange !== "All Time" ||
    !selectedSources.includes("All Sources") ||
    campaign !== "All Campaigns" ||
    owner !== "All Owners"

  const clearFilters = () => {
    setDateRange("All Time")
    setSelectedSources(["All Sources"])
    setCampaign("All Campaigns")
    setOwner("All Owners")
  }

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* ============================================ */}
      {/* PAGE HEADER */}
      {/* ============================================ */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            {/* <h1 className="text-xl md:text-2xl font-semibold text-slate-900">Lead Source Performance</h1>
            <p className="text-sm text-slate-500 mt-1">
              Compare lead volume, quality, and conversions across acquisition channels
            </p> */}
          </div>
          <div className="flex items-center gap-2">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                  {currentView}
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
                    {view !== currentView && <span className="w-5" />}
                    {view}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Export Button */}
            <Button variant="outline" size="sm" className="gap-2 bg-transparent">
              <Download size={14} />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* STICKY FILTER BAR - Desktop */}
      {/* ============================================ */}
      <div className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <Calendar size={14} />
                {dateRange}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {dateOptions.map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => setDateRange(option)}
                  className="cursor-pointer"
                >
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Lead Source (Multi-select simulation) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                {selectedSources.includes("All Sources") ? "All Sources" : `${selectedSources.length} Sources`}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {sourceOptions.map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => {
                    if (option === "All Sources") {
                      setSelectedSources(["All Sources"])
                    } else {
                      setSelectedSources(prev => {
                        const filtered = prev.filter(s => s !== "All Sources")
                        if (filtered.includes(option)) {
                          const result = filtered.filter(s => s !== option)
                          return result.length === 0 ? ["All Sources"] : result
                        }
                        return [...filtered, option]
                      })
                    }
                  }}
                  className="cursor-pointer"
                >
                  {(selectedSources.includes(option) || (option === "All Sources" && selectedSources.includes("All Sources"))) && (
                    <Check size={14} className="mr-2" />
                  )}
                  {!selectedSources.includes(option) && option !== "All Sources" && <span className="w-5" />}
                  {option === "All Sources" && !selectedSources.includes("All Sources") && <span className="w-5" />}
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Campaign */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                {campaign}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {campaignOptions.map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => setCampaign(option)}
                  className="cursor-pointer"
                >
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Owner */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                {owner}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {ownerOptions.map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => setOwner(option)}
                  className="cursor-pointer"
                >
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="gap-1 text-slate-500 hover:text-slate-700"
            >
              <X size={14} />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* ============================================ */}
      {/* MOBILE FILTER BUTTON */}
      {/* ============================================ */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMobileFiltersOpen(true)}
          className="w-full justify-between bg-transparent"
        >
          <span>Filters {hasActiveFilters && `(${[dateRange !== "Last 30 Days", !selectedSources.includes("All Sources"), campaign !== "All Campaigns", owner !== "All Owners"].filter(Boolean).length})`}</span>
          <ChevronDown size={14} />
        </Button>
      </div>

      {/* ============================================ */}
      {/* MOBILE FILTER BOTTOM SHEET */}
      {/* ============================================ */}
      {mobileFiltersOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-xl p-4 space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Filters</h3>
              <Button variant="ghost" size="sm" onClick={() => setMobileFiltersOpen(false)}>
                <X size={18} />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  {dateOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Campaign</label>
                <select
                  value={campaign}
                  onChange={(e) => setCampaign(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  {campaignOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Owner</label>
                <select
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  {ownerOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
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

      {/* ============================================ */}
      {/* MAIN CONTENT */}
      {/* ============================================ */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="text-slate-500 text-sm font-medium">Fetching report data...</p>
          </div>
        ) : (
          <>
            {/* ============================================ */}
            {/* KPI SUMMARY CARDS */}
            {/* ============================================ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Leads */}
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Total Leads</span>
                  <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Users size={18} className="text-blue-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-slate-900">{totalLeads.toLocaleString()}</span>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600">+12.5%</span>
                    <span className="text-xs text-slate-400">vs last period</span>
                  </div>
                </div>
              </div>

              {/* Qualified Leads % */}
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Qualified Leads</span>
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <Target size={18} className="text-emerald-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-slate-900">{qualifiedRate}%</span>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600">+3.2%</span>
                    <span className="text-xs text-slate-400">vs last period</span>
                  </div>
                </div>
              </div>

              {/* Conversion Rate */}
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Lead to Opportunity</span>
                  <div className="w-9 h-9 rounded-lg bg-violet-50 flex items-center justify-center">
                    <TrendingUp size={18} className="text-violet-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-slate-900">{conversionRate}%</span>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600">+1.8%</span>
                    <span className="text-xs text-slate-400">vs last period</span>
                  </div>
                </div>
              </div>

              {/* Best Performing Source */}
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Best Source</span>
                  <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                    <Award size={18} className="text-amber-600" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-slate-900">{bestSource.source}</span>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-slate-500">
                      {((bestSource.converted / bestSource.leads) * 100).toFixed(1)}% conversion rate
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ============================================ */}
            {/* PRIMARY & SECONDARY CHARTS + INSIGHTS */}
            {/* ============================================ */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Primary: Bar Chart - 2 cols on XL */}
              <div className="xl:col-span-2 space-y-6">
                {/* Grouped Bar Chart */}
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                    <h3 className="text-base font-semibold text-slate-900">Lead Source Comparison</h3>
                    <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
                      <button
                        onClick={() => setChartMode("total")}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                          chartMode === "total"
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        )}
                      >
                        Total Leads
                      </button>
                      <button
                        onClick={() => setChartMode("qualified")}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                          chartMode === "qualified"
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        )}
                      >
                        Qualified
                      </button>
                      <button
                        onClick={() => setChartMode("converted")}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                          chartMode === "converted"
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        )}
                      >
                        Converted
                      </button>
                    </div>
                  </div>

                  {/* Bar Chart */}
                  <div className="space-y-4">
                    {sourceData.map((item) => {
                      const value = getChartValue(item)
                      const percentage = (value / maxChartValue) * 100
                      return (
                        <div key={item.source} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-sm"
                                style={{ backgroundColor: sourceColors[item.source] }}
                              />
                              <span className="font-medium text-slate-700">{item.source}</span>
                            </div>
                            <span className="text-slate-600 font-medium">{value.toLocaleString()}</span>
                          </div>
                          <div className="h-8 bg-slate-100 rounded-lg overflow-hidden">
                            <div
                              className="h-full rounded-lg transition-all duration-500 ease-out"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: sourceColors[item.source] || "#94a3b8"
                              }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Secondary Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Pie Chart - Lead Distribution */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h3 className="text-base font-semibold text-slate-900 mb-4">Lead Distribution by Source</h3>
                    <div className="flex flex-col items-center">
                      {/* Simple Donut Chart */}
                      {/* Simple Donut Chart */}
                      <div className="relative w-40 h-40 mb-4">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                          {(() => {
                            let cumulativePercent = 0
                            return sourceData.map((item) => {
                              const value = Number(getChartValue(item)) || 0
                              if (value === 0) return null
                              const percent = (value / pieTotal) * 100
                              const strokeDasharray = `${percent} ${100 - percent}`
                              const strokeDashoffset = -cumulativePercent
                              cumulativePercent += percent
                              return (
                                <circle
                                  key={item.source}
                                  cx="50"
                                  cy="50"
                                  r="40"
                                  fill="none"
                                  stroke={sourceColors[item.source] || "#94a3b8"}
                                  strokeWidth="20"
                                  strokeDasharray={strokeDasharray}
                                  strokeDashoffset={strokeDashoffset}
                                  pathLength="100"
                                  className="transition-all duration-500"
                                />
                              )
                            })
                          })()}
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-slate-900">{Math.round(pieTotal === 1 && sourceData.length === 0 ? 0 : pieTotal).toLocaleString()}</div>
                            <div className="text-xs text-slate-500">Total</div>
                          </div>
                        </div>
                      </div>
                      {/* Legend */}
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2 w-full overflow-y-auto max-h-32 pr-2">
                        {sourceData.map((item) => {
                          const value = Number(getChartValue(item)) || 0
                          const percent = pieTotal > 0 ? ((value / pieTotal) * 100).toFixed(1) : "0.0"
                          return (
                            <div key={item.source} className="flex items-center gap-2 text-sm">
                              <div
                                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                                style={{ backgroundColor: sourceColors[item.source] || "#94a3b8" }}
                              />
                              <span className="text-slate-600 truncate max-w-[80px]">{item.source}</span>
                              <span className="text-slate-400 ml-auto">{percent}%</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Line Chart - Trend Over Time */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h3 className="text-base font-semibold text-slate-900 mb-4">Lead Trend Over Time</h3>
                    <div className="relative h-48">
                      {/* Y-axis labels */}
                      <div className="absolute left-0 top-0 bottom-6 w-8 flex flex-col justify-between text-xs text-slate-400">
                        <span>80</span>
                        <span>60</span>
                        <span>40</span>
                        <span>20</span>
                        <span>0</span>
                      </div>
                      {/* Chart area */}
                      <div className="ml-10 h-full pb-6">
                        <svg viewBox="0 0 500 160" className="w-full h-full" preserveAspectRatio="none">
                          {/* Grid lines */}
                          {[0, 40, 80, 120, 160].map((y) => (
                            <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="#e2e8f0" strokeWidth="1" />
                          ))}
                          {/* Lines for each source */}
                          {Object.keys(sourceColors).map((source) => {
                            if (!trendData.length) return null
                            const points = trendData.map((d, i) => {
                              const x = trendData.length > 1 ? (i / (trendData.length - 1)) * 480 + 10 : 250
                              // Dynamic scaling for Y axis - finding max trend value
                              const maxVal = Math.max(...trendData.map(v => Object.values(v).filter(val => typeof val === 'number').reduce((a, b) => Math.max(a as number, b as number), 0) as number), 10)
                              const y = 160 - ((d[source as keyof typeof d] as number || 0) / maxVal) * 140 - 10
                              return `${x},${y}`
                            }).join(" ")
                            return (
                              <polyline
                                key={source}
                                points={points}
                                fill="none"
                                stroke={sourceColors[source]}
                                strokeWidth="2"
                                className="transition-all duration-500"
                              />
                            )
                          })}
                        </svg>
                        {/* X-axis labels */}
                        <div className="flex justify-between text-xs text-slate-400 mt-1">
                          {trendData.map((d) => (
                            <span key={d.month}>{d.month}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    {/* Compact legend */}
                    <div className="flex flex-wrap gap-3 mt-2">
                      {Object.entries(sourceColors).map(([source, color]) => (
                        <div key={source} className="flex items-center gap-1.5 text-xs">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                          <span className="text-slate-500">{source}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Insight Panel - 1 col on XL */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 h-fit">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb size={18} className="text-amber-500" />
                  <h3 className="text-base font-semibold text-slate-900">Key Insights</h3>
                </div>
                <div className="space-y-4">
                  {/* Success Insight */}
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
                    <div className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <TrendingUp size={12} className="text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-emerald-800">Referrals have highest conversion</p>
                        <p className="text-xs text-emerald-700 mt-1">
                          Referral leads convert at 45.2%, nearly 3x the average. Consider expanding referral programs.
                        </p>
                        <button className="text-xs font-medium text-emerald-700 hover:text-emerald-800 mt-2">
                          Launch referral campaign →
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Warning Insight */}
                  <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg">
                    <div className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <AlertTriangle size={12} className="text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-amber-800">Paid Ads generating low-quality leads</p>
                        <p className="text-xs text-amber-700 mt-1">
                          Despite high volume (678 leads), Ads only convert at 9.9%. Review targeting and messaging.
                        </p>
                        <button className="text-xs font-medium text-amber-700 hover:text-amber-800 mt-2">
                          Audit ad campaigns →
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Info Insight */}
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <div className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Info size={12} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-blue-800">LinkedIn shows consistent quality</p>
                        <p className="text-xs text-blue-700 mt-1">
                          LinkedIn leads have a 60.9% qualified rate with balanced volume and quality.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Info Insight */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Info size={12} className="text-slate-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">Website leads need nurturing</p>
                        <p className="text-xs text-slate-600 mt-1">
                          High volume but 41% qualification rate suggests adding lead scoring and nurture campaigns.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ============================================ */}
            {/* COLLAPSIBLE DATA TABLE */}
            {/* ============================================ */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <button
                onClick={() => setTableExpanded(!tableExpanded)}
                className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">Detailed Breakdown by Source</h3>
                  <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    {sourceData.length} sources
                  </span>
                </div>
                {tableExpanded ? (
                  <ChevronUp size={18} className="text-slate-500" />
                ) : (
                  <ChevronDown size={18} className="text-slate-500" />
                )}
              </button>

              {tableExpanded && (
                <div className="border-t border-slate-200 overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left text-xs font-semibold text-slate-600 px-4 py-3">Lead Source</th>
                        <th className="text-right text-xs font-semibold text-slate-600 px-4 py-3">Total Leads</th>
                        <th className="text-right text-xs font-semibold text-slate-600 px-4 py-3">Qualified</th>
                        <th className="text-right text-xs font-semibold text-slate-600 px-4 py-3">Conversion Rate</th>
                        <th className="text-right text-xs font-semibold text-slate-600 px-4 py-3">Opportunities</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sourceData.map((item) => (
                        <tr key={item.source} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-2.5 h-2.5 rounded-sm"
                                style={{ backgroundColor: sourceColors[item.source] }}
                              />
                              <span className="text-sm font-medium text-slate-900">{item.source}</span>
                            </div>
                          </td>
                          <td className="text-right text-sm text-slate-600 px-4 py-3">{item.leads.toLocaleString()}</td>
                          <td className="text-right text-sm text-slate-600 px-4 py-3">{item.qualified.toLocaleString()}</td>
                          <td className="text-right text-sm px-4 py-3">
                            <span className={cn(
                              "font-medium",
                              (item.converted / item.leads) * 100 > 25 ? "text-emerald-600" :
                                (item.converted / item.leads) * 100 > 15 ? "text-amber-600" : "text-slate-600"
                            )}>
                              {((item.converted / item.leads) * 100).toFixed(1)}%
                            </span>
                          </td>
                          <td className="text-right text-sm text-slate-600 px-4 py-3">{item.opportunities}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t border-slate-200">
                      <tr>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900">Total</td>
                        <td className="text-right px-4 py-3 text-sm font-semibold text-slate-900">{totalLeads.toLocaleString()}</td>
                        <td className="text-right px-4 py-3 text-sm font-semibold text-slate-900">{totalQualified.toLocaleString()}</td>
                        <td className="text-right px-4 py-3 text-sm font-semibold text-slate-900">{conversionRate}%</td>
                        <td className="text-right px-4 py-3 text-sm font-semibold text-slate-900">
                          {sourceData.reduce((sum, d) => sum + d.opportunities, 0)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
