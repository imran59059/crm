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
  Loader2,
  UserCheck
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { reportsApi } from "@/lib/api/reports"
import { statusApi, type LeadStatus } from "@/lib/api/statuses"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
  "Organic": "#06b6d4",
  "Direct": "#f97316",
  "Google": "#4285F4",
  "Facebook": "#1877F2",
  "website_contact_form": "#10b981",
  "email campaign": "#b9b910ff",
  "Internal": "#6366f1",
  "Other": "#64748b",
  "Unknown": "#94a3b8"
}

const savedViews = ["Default View", "Marketing ROI", "Q4 Analysis", "Executive Summary"]
const dateOptions = ["All Time", "Last 7 Days", "Last 30 Days", "Last 90 Days", "This Quarter", "This Year"]
const campaignOptions = ["All Campaigns", "Spring Launch", "Summer Sale", "Q4 Push", "Brand Awareness"]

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
  const [refreshing, setRefreshing] = useState(false)
  const [sourceData, setSourceData] = useState<any[]>([])
  const [sourceOptions, setSourceOptions] = useState<string[]>(["All Sources"])
  const [ownerOptions, setOwnerOptions] = useState<{ id: string, name: string }[]>([{ id: "All Owners", name: "All Owners" }])
  const [trendData, setTrendData] = useState<any[]>([])
  const [leadStatuses, setLeadStatuses] = useState<LeadStatus[]>([])
  const [selectedQualifiedStatus, setSelectedQualifiedStatus] = useState<string>("qualified")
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
    fetchStatuses()
    fetchSources()
    fetchOwners()
  }, [])

  useEffect(() => {
    fetchData('initial')
  }, [dateRange, selectedSources, owner])

  useEffect(() => {
    // Skip initial fetch of status if it's the first render
    if (!loading) {
      fetchData('status')
    }
  }, [selectedQualifiedStatus])

  const fetchSources = async () => {
    try {
      const response = await reportsApi.getLeadsReport({ type: 'lead-sources' })
      if (response.success && Array.isArray(response.data)) {
        setSourceOptions(["All Sources", ...response.data])
      }
    } catch (error) {
      console.error("Failed to fetch sources:", error)
    }
  }

  const fetchOwners = async () => {
    try {
      const response = await reportsApi.getLeadsReport({ type: 'lead-owners' })
      if (response.success && Array.isArray(response.data)) {
        setOwnerOptions([{ id: "All Owners", name: "All Owners" }, ...response.data])
      }
    } catch (error) {
      console.error("Failed to fetch owners:", error)
    }
  }

  const fetchStatuses = async () => {
    try {
      const response = await statusApi.getStatuses()
      setLeadStatuses(response.data)
      // Set to system default by default
      setSelectedQualifiedStatus("system_default")
    } catch (error) {
      console.error("Failed to fetch statuses:", error)
    }
  }

  const fetchData = async (type: 'initial' | 'status' = 'initial') => {
    try {
      if (type === 'initial') {
        setLoading(true)
      } else {
        setRefreshing(true)
      }

      const dateParams = getDateParams(dateRange);

      // Fetch Source Performance (Always needed)
      const performanceRes = await reportsApi.getLeadsReport({
        type: 'source-performance',
        qualifiedStatus: selectedQualifiedStatus === 'system_default' ? undefined : selectedQualifiedStatus,
        sources: selectedSources,
        owner: owner,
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

      // ONLY fetch Trend Data on initial load or date change
      if (type === 'initial') {
        const trendRes = await reportsApi.getLeadsReport({
          type: 'trend',
          sources: selectedSources,
          owner: owner,
          ...dateParams
        })
        if (trendRes.success) {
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
      }
    } catch (error) {
      console.error("Failed to fetch report data:", error)
      toast.error("Failed to load report data")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // ============================================
  // CALCULATIONS
  // ============================================

  const { totalLeads, totalQualified, totalConverted, qualifiedRate, conversionRate, bestSource, insights } = useMemo(() => {
    const leadsSum = sourceData.reduce((sum: number, d: any) => sum + d.leads, 0)
    const qualifiedSum = sourceData.reduce((sum: number, d: any) => sum + d.qualified, 0)
    const convertedSum = sourceData.reduce((sum: number, d: any) => sum + d.converted, 0)
    const qRate = leadsSum > 0 ? ((qualifiedSum / leadsSum) * 100).toFixed(1) : "0.0"
    const cRate = leadsSum > 0 ? ((convertedSum / leadsSum) * 100).toFixed(1) : "0.0"

    const bestSrc = sourceData.length > 0 ? sourceData.reduce((best: any, current: any) => {
      // 1. Priority: Absolute Converted Count (Actual Success)
      if (current.converted > best.converted) return current
      if (current.converted < best.converted) return best

      // 2. If tied on converted count, use Conversion Rate (Efficiency)
      const currentRate = current.leads > 0 ? (current.converted / current.leads) : 0
      const bestRate = best.leads > 0 ? (best.converted / best.leads) : 0
      if (currentRate > bestRate) return current
      if (currentRate < bestRate) return best

      // 3. If still tied (e.g., both 0 conversions), use Qualified Count (Potential)
      if (current.qualified > best.qualified) return current
      if (current.qualified < best.qualified) return best

      // 4. Finally, use Total Lead Volume
      return current.leads > best.leads ? current : best
    }) : { source: "N/A", converted: 0, qualified: 0, leads: 0 }

    // Generate Insights
    const generatedInsights: any[] = []

    if (sourceData.length > 0) {
      // 1. Success Insight: Highest Conversion Rate
      const bestConv = [...sourceData].sort((a: any, b: any) => {
        const rateA = a.leads > 0 ? a.converted / a.leads : 0
        const rateB = b.leads > 0 ? b.converted / b.leads : 0
        return rateB - rateA
      })[0]

      if (bestConv && bestConv.converted > 0) {
        const rate = ((bestConv.converted / bestConv.leads) * 100).toFixed(1)
        generatedInsights.push({
          type: 'success',
          title: `${bestConv.source} has highest conversion`,
          message: `${bestConv.source} leads convert at ${rate}%, which is performing better than other channels.`,
          action: `Optimize ${bestConv.source} →`
        })
      }

      // 2. Warning Insight: High Volume, Low Conversion
      const avgConvRate = leadsSum > 0 ? convertedSum / leadsSum : 0
      const highVolLowConv = sourceData.find((s: any) =>
        s.leads > (leadsSum / sourceData.length) &&
        (s.leads > 0 ? s.converted / s.leads : 0) < (avgConvRate * 0.8)
      )

      if (highVolLowConv) {
        generatedInsights.push({
          type: 'warning',
          title: `${highVolLowConv.source} has low conversion`,
          message: `${highVolLowConv.source} generates high volume (${highVolLowConv.leads} leads) but only ${((highVolLowConv.converted / highVolLowConv.leads) * 100).toFixed(1)}% convert.`,
          action: 'Audit targeting →'
        })
      }

      // 3. Info Insight: Status Quality
      const bestQuality = [...sourceData].sort((a: any, b: any) => {
        const rateA = a.leads > 0 ? a.qualified / a.leads : 0
        const rateB = b.leads > 0 ? b.qualified / b.leads : 0
        return rateB - rateA
      })[0]

      if (bestQuality && bestQuality.qualified > 0) {
        const selectedLabel = leadStatuses.find(s => s.value === selectedQualifiedStatus)?.label || "Qualified"
        generatedInsights.push({
          type: 'info',
          title: `${bestQuality.source} shows consistent quality`,
          message: `${bestQuality.source} leads have the highest ${selectedLabel} rate at ${((bestQuality.qualified / bestQuality.leads) * 100).toFixed(1)}%.`,
        })
      }

      // 4. Nurture Insight: High Leads, Low Qualified
      const needsNurture = sourceData.find((s: any) =>
        s.leads > 5 &&
        (s.leads > 0 ? s.qualified / s.leads : 0) < 0.3
      )

      if (needsNurture) {
        generatedInsights.push({
          type: 'slate',
          title: `${needsNurture.source} needs nurturing`,
          message: `High volume from ${needsNurture.source} but low qualification rate suggests adding lead scoring and nurture campaigns.`,
        })
      }
    }

    return {
      totalLeads: leadsSum,
      totalQualified: qualifiedSum,
      totalConverted: convertedSum,
      qualifiedRate: qRate,
      conversionRate: cRate,
      bestSource: bestSrc,
      insights: generatedInsights
    }
  }, [sourceData, leadStatuses, selectedQualifiedStatus])

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'success': return <TrendingUp size={12} className="text-emerald-500" />
      case 'warning': return <AlertTriangle size={12} className="text-amber-500" />
      case 'info': return <Info size={12} className="text-primary" />
      default: return <Info size={12} className="text-muted-foreground" />
    }
  }

  const getInsightStyles = (type: string) => {
    switch (type) {
      case 'success': return "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
      case 'warning': return "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
      case 'info': return "bg-primary/10 border-primary/20 text-primary"
      default: return "bg-muted border-border text-muted-foreground"
    }
  }

  const getInsightBg = (type: string) => {
    switch (type) {
      case 'success': return "bg-emerald-500/20"
      case 'warning': return "bg-amber-500/20"
      case 'info': return "bg-primary/20"
      default: return "bg-muted"
    }
  }

  const getChartValue = (item: any) => {
    switch (chartMode) {
      case "qualified": return item.qualified
      case "converted": return item.converted
      default: return item.leads
    }
  }

  const maxChartValue = useMemo(() => {
    const values = sourceData.map((item: any) => getChartValue(item))
    const max = values.length > 0 ? Math.max(...values) : 0
    return max === 0 ? 1 : max // Avoid division by zero
  }, [sourceData, chartMode])

  const pieTotal = useMemo(() =>
    sourceData.reduce((sum: number, d: any) => sum + getChartValue(d), 0) || 1 // Avoid division by zero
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
    <div className="flex flex-col h-full bg-background">
      {/* ============================================ */}


      {/* ============================================ */}
      {/* STICKY FILTER BAR - Desktop */}
      {/* ============================================ */}
      <div className="hidden md:block sticky top-0 z-30 bg-card border-b border-border px-6 py-3">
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
                {ownerOptions.find(o => o.id === owner)?.name || owner}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {ownerOptions.map((option) => (
                <DropdownMenuItem
                  key={option.id}
                  onClick={() => setOwner(option.id)}
                  className="cursor-pointer"
                >
                  {option.name}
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
              className="gap-1 text-muted-foreground hover:text-foreground"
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
      <div className="md:hidden sticky top-0 z-30 bg-card border-b border-border px-4 py-3">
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
          <div className="absolute bottom-0 left-0 right-0 bg-card rounded-t-xl p-4 space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Filters</h3>
              <Button variant="ghost" size="sm" onClick={() => setMobileFiltersOpen(false)}>
                <X size={18} />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Lead Source</label>
                <div className="grid grid-cols-2 gap-2">
                  {sourceOptions.map((option) => (
                    <button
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
                      className={cn(
                        "text-left px-3 py-2 text-xs rounded-lg border transition-colors",
                        (selectedSources.includes(option) || (option === "All Sources" && selectedSources.includes("All Sources")))
                          ? "bg-primary/10 border-primary/20 text-primary font-medium"
                          : "bg-background border-border text-muted-foreground"
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-background text-foreground"
                >
                  {dateOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Campaign</label>
                <select
                  value={campaign}
                  onChange={(e) => setCampaign(e.target.value)}
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background text-foreground"
                >
                  {campaignOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Owner</label>
                <select
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-background text-foreground"
                >
                  {ownerOptions.map(opt => <option key={opt.id} value={opt.id}>{opt.name}</option>)}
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
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground text-sm font-medium">Fetching report data...</p>
          </div>
        ) : (
          <>
            {/* ============================================ */}
            {/* KPI SUMMARY CARDS */}
            {/* ============================================ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Leads */}
              <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Total Leads</span>
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Users size={18} className="text-primary" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-foreground">{totalLeads.toLocaleString()}</span>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600">+12.5%</span>
                    <span className="text-xs text-muted-foreground/60">vs last period</span>
                  </div>
                </div>
              </div>

              {/* Dynamic Status Count % */}
              <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    Qualified Leads
                  </span>
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Target size={18} className="text-emerald-500" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-foreground">
                    {totalLeads > 0 ? ((totalQualified / totalLeads) * 100).toFixed(1) : "0.0"}%
                  </span>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600">+3.2%</span>
                    <span className="text-xs text-muted-foreground/60">vs last period</span>
                  </div>
                </div>
              </div>

              {/* Conversion Rate */}
              <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Lead to Opportunity</span>
                  <div className="w-9 h-9 rounded-lg bg-violet-500/10 flex items-center justify-center">
                    <TrendingUp size={18} className="text-violet-500" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-foreground">{conversionRate}%</span>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600">+1.8%</span>
                    <span className="text-xs text-muted-foreground/60">vs last period</span>
                  </div>
                </div>
              </div>

              {/* Best Performing Source */}
              <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Best Source</span>
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <Award size={18} className="text-amber-500" />
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-foreground">{bestSource.source}</span>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-muted-foreground/60">
                      {bestSource.leads > 0 ? ((bestSource.converted / bestSource.leads) * 100).toFixed(1) : "0.0"}% conversion rate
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
                <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                    <h3 className="text-base font-semibold text-foreground">Lead Source Comparison</h3>
                    <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                      <button
                        onClick={() => setChartMode("total")}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                          chartMode === "total"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Total Leads
                      </button>
                      <button
                        onClick={() => setChartMode("qualified")}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                          chartMode === "qualified"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Qualified
                      </button>
                      <button
                        onClick={() => setChartMode("converted")}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                          chartMode === "converted"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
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
                              <span className="font-medium text-foreground">{item.source}</span>
                            </div>
                            <span className="text-muted-foreground font-medium">{value.toLocaleString()}</span>
                          </div>
                          <div className="h-8 bg-muted rounded-lg overflow-hidden">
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


              </div>

              {/* Insight Panel - 1 col on XL */}
              <div className="bg-card rounded-xl border border-border p-5 h-fit shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb size={18} className="text-amber-500" />
                  <h3 className="text-base font-semibold text-foreground">Key Insights</h3>
                </div>
                <div className="space-y-4">
                  {insights.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                      <p className="text-xs">No insights available for this period.</p>
                    </div>
                  ) : (
                    insights.map((insight, idx) => (
                      <div key={idx} className={cn("p-3 border rounded-lg", getInsightStyles(insight.type))}>
                        <div className="flex items-start gap-2">
                          <div className={cn("w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5", getInsightBg(insight.type))}>
                            {getInsightIcon(insight.type)}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{insight.title}</p>
                            <p className="text-xs mt-1 opacity-90">{insight.message}</p>
                            {insight.action && (
                              <button className="text-xs font-medium mt-2 hover:underline">
                                {insight.action}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            {/* Secondary Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pie Chart - Lead Distribution */}
              <div className="bg-card rounded-xl border border-border p-5">
                <h3 className="text-base font-semibold text-foreground mb-4">Lead Distribution by Source</h3>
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
                        <div className="text-2xl font-bold text-foreground">{Math.round(pieTotal === 1 && sourceData.length === 0 ? 0 : pieTotal).toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">Total Leads</div>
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
                          <span className="text-muted-foreground truncate max-w-[80px]">{item.source}</span>
                          <span className="text-muted-foreground/60 ml-auto">{percent}%</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Line Chart - Trend Over Time */}
              <div className="bg-card rounded-xl border border-border p-5">
                <h3 className="text-base font-semibold text-foreground mb-4">Lead Trend Over Time</h3>
                <div className="relative h-48">
                  {/* Y-axis labels */}
                  <div className="absolute left-0 top-0 bottom-6 w-8 flex flex-col justify-between text-[10px] text-muted-foreground/60">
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
                        <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="currentColor" className="text-border/50" strokeWidth="1" />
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
                    <div className="flex justify-between text-[10px] text-muted-foreground/60 mt-1">
                      {trendData.map((d) => (
                        <span key={d.month}>{d.month}</span>
                      ))}
                    </div>
                  </div>
                </div>
                {/* Compact legend */}
                <div className="flex flex-wrap gap-3 mt-2 px-1">
                  {Object.entries(sourceColors).map(([source, color]) => (
                    <div key={source} className="flex items-center gap-1.5 text-[10px]">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-muted-foreground/80">{source}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* ============================================ */}
            {/* COLLAPSIBLE DATA TABLE */}
            {/* ============================================ */}
            <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
              <button
                onClick={() => setTableExpanded(!tableExpanded)}
                className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-foreground">Detailed Breakdown by Source</h3>
                  <span className="text-xs text-muted-foreground bg-muted/50 border border-border px-2 py-0.5 rounded-full">
                    {sourceData.length} sources
                  </span>
                </div>
                {tableExpanded ? (
                  <ChevronUp size={18} className="text-muted-foreground" />
                ) : (
                  <ChevronDown size={18} className="text-muted-foreground" />
                )}
              </button>

              {tableExpanded && (
                <div className="border-t border-border overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3 uppercase tracking-wider">Lead Source</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3 uppercase tracking-wider">Total Leads</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3 uppercase tracking-wider">Qualified</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3 uppercase tracking-wider">Conversion Rate</th>
                        <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3 uppercase tracking-wider">Opportunities</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {sourceData.map((item) => (
                        <tr key={item.source} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-2.5 h-2.5 rounded-sm"
                                style={{ backgroundColor: sourceColors[item.source] }}
                              />
                              <span className="text-sm font-medium text-foreground">{item.source}</span>
                            </div>
                          </td>
                          <td className="text-right text-sm text-muted-foreground px-4 py-3">{item.leads.toLocaleString()}</td>
                          <td className="text-right text-sm text-muted-foreground px-4 py-3">{item.qualified.toLocaleString()}</td>
                          <td className="text-right text-sm px-4 py-3">
                            <span className={cn(
                              "font-medium",
                              (item.converted / item.leads) * 100 > 25 ? "text-emerald-500" :
                                (item.converted / item.leads) * 100 > 15 ? "text-amber-500" : "text-muted-foreground"
                            )}>
                              {((item.converted / item.leads) * 100).toFixed(1)}%
                            </span>
                          </td>
                          <td className="text-right text-sm text-muted-foreground px-4 py-3">{item.opportunities}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-muted/50 border-t border-border font-bold">
                      <tr>
                        <td className="px-4 py-3 text-sm text-foreground">Total</td>
                        <td className="text-right px-4 py-3 text-sm text-foreground">{totalLeads.toLocaleString()}</td>
                        <td className="text-right px-4 py-3 text-sm text-foreground">{totalQualified.toLocaleString()}</td>
                        <td className="text-right px-4 py-3 text-sm text-foreground">{conversionRate}%</td>
                        <td className="text-right px-4 py-3 text-sm text-foreground">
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
