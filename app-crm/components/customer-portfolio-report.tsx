"use client"

import React, { useState, useEffect } from "react"
import {
  Download,
  ChevronDown,
  ChevronUp,
  Building2,
  DollarSign,
  TrendingUp,
  PieChart,
  Check,
  X,
  Filter,
  Calendar,
  Users,
  ChevronRight,
  Award,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { reportsApi } from "@/lib/api/reports"
import { usersApi } from "@/lib/api/users"
import { toast } from "sonner"

export function CustomerPortfolioReport() {
  const [dateRange, setDateRange] = useState("This Year")
  const [metricType, setMetricType] = useState<"revenue" | "deals">("revenue")
  const [selectedOwner, setSelectedOwner] = useState("All Owners")
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null)
  const [tableExpanded, setTableExpanded] = useState(false)

  const [loading, setLoading] = useState(true)
  const [industryData, setIndustryData] = useState<any[]>([])
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [totalCustomers, setTotalCustomers] = useState(0)
  const [totalDeals, setTotalDeals] = useState(0)
  const [availableOwners, setAvailableOwners] = useState<any[]>([])

  // Fetch initial data (users)
  useEffect(() => {
    const fetchOwners = async () => {
      try {
        const res = await usersApi.getAll()
        setAvailableOwners(res.data)
      } catch (error) {
        toast.error("Failed to load owners")
      }
    }
    fetchOwners()
  }, [])

  // Fetch report data
  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true)
      try {
        const res = await reportsApi.getSalesReport({
          type: 'customer-portfolio' as any,
          dateRange: dateRange,
          owner: selectedOwner === "All Owners" ? undefined : selectedOwner
        })
        if (res.success) {
          setIndustryData(res.data.industryData)
          setTotalRevenue(res.data.totalRevenue)
          setTotalCustomers(res.data.totalCustomers)
          setTotalDeals(res.data.totalDeals)

          // Reset selected industry if it doesn't exist in new data
          if (selectedIndustry && !res.data.industryData.find((i: any) => i.id === selectedIndustry)) {
            setSelectedIndustry(null)
          }
        }
      } catch (error) {
        toast.error("Failed to load portfolio data")
      } finally {
        setLoading(false)
      }
    }
    fetchReport()
  }, [dateRange, selectedOwner])

  // Get metric value based on toggle
  const getMetricValue = (item: any) => {
    return metricType === "revenue" ? item.revenue : item.deals
  }

  const getTotal = () => {
    return metricType === "revenue" ? totalRevenue : totalDeals
  }

  const formatValue = (value: number) => {
    if (metricType === "revenue") {
      return formatCurrency(value)
    }
    return value.toString()
  }

  const formatCurrency = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
    return `$${value.toLocaleString()}`
  }

  // Calculate pie chart angles
  const calculatePieSlices = () => {
    let startAngle = 0
    return industryData.map((item) => {
      const value = getMetricValue(item)
      const percentage = (value / getTotal()) * 100
      const angle = (percentage / 100) * 360
      const slice = {
        ...item,
        percentage,
        startAngle,
        endAngle: startAngle + angle,
      }
      startAngle += angle
      return slice
    })
  }

  const pieSlices = calculatePieSlices()

  // Convert angle to SVG arc path
  const describeArc = (startAngle: number, endAngle: number, radius: number = 80) => {
    const startRad = ((startAngle - 90) * Math.PI) / 180
    const endRad = ((endAngle - 90) * Math.PI) / 180
    const x1 = 100 + radius * Math.cos(startRad)
    const y1 = 100 + radius * Math.sin(startRad)
    const x2 = 100 + radius * Math.cos(endRad)
    const y2 = 100 + radius * Math.sin(endRad)
    const largeArc = endAngle - startAngle > 180 ? 1 : 0
    return `M 100 100 L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`
  }

  const selectedIndustryData = selectedIndustry
    ? industryData.find(i => i.id === selectedIndustry)
    : null

  // Top 3 industries
  const topIndustries = [...industryData]
    .sort((a, b) => getMetricValue(b) - getMetricValue(a))
    .slice(0, 3)

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      {loading && (
        <div className="absolute inset-0 bg-background/50 z-50 flex items-center justify-center backdrop-blur-[1px]">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      )}

      {/* Sticky Filter Bar */}
      <div className="sticky top-0 z-30 bg-card border-b border-border px-4 sm:px-6 py-3">
        {/* Desktop Filters */}
        <div className="hidden md:flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-muted/50">
                <Calendar size={16} className="text-muted-foreground" />
                {dateRange}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="bg-card border-border text-card-foreground">
              {["This Month", "This Quarter", "This Year", "Last Year", "All Time"].map((range) => (
                <DropdownMenuItem key={range} onClick={() => setDateRange(range)} className="cursor-pointer">
                  {range === dateRange && <Check size={14} className="mr-2" />}
                  {range !== dateRange && <span className="mr-6" />}
                  {range}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Metric Toggle */}
          <div className="flex items-center rounded-lg border border-border bg-background p-1">
            <button
              onClick={() => setMetricType("revenue")}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                metricType === "revenue" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              )}
            >
              Revenue
            </button>
            <button
              onClick={() => setMetricType("deals")}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                metricType === "deals" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              )}
            >
              Deal Count
            </button>
          </div>

          {/* Owner Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-muted/50">
                <Users size={16} className="text-muted-foreground" />
                {selectedOwner}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="bg-card border-border text-card-foreground">
              <DropdownMenuItem onClick={() => setSelectedOwner("All Owners")} className="cursor-pointer">
                {"All Owners" === selectedOwner && <Check size={14} className="mr-2" />}
                {"All Owners" !== selectedOwner && <span className="mr-6" />}
                All Owners
              </DropdownMenuItem>
              {availableOwners.map((owner) => {
                const name = `${owner.first_name} ${owner.last_name}`
                return (
                  <DropdownMenuItem key={owner.id} onClick={() => setSelectedOwner(name)} className="cursor-pointer">
                    {name === selectedOwner && <Check size={14} className="mr-2" />}
                    {name !== selectedOwner && <span className="mr-6" />}
                    {name}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Filter Button */}
        <div className="md:hidden">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground"
          >
            <Filter size={16} />
            Filters
            <ChevronDown size={14} />
          </button>
        </div>
      </div>

      {/* Mobile Filter Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-card rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto border-t border-border text-card-foreground shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-foreground">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-2 hover:bg-muted rounded-lg">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background text-foreground px-3 py-2 text-sm"
                >
                  {["This Month", "This Quarter", "This Year", "Last Year", "All Time"].map((range) => (
                    <option key={range} value={range}>{range}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Metric</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setMetricType("revenue")}
                    className={cn(
                      "flex-1 py-2 rounded-lg text-sm font-medium border transition-colors",
                      metricType === "revenue" ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground bg-background"
                    )}
                  >
                    Revenue
                  </button>
                  <button
                    onClick={() => setMetricType("deals")}
                    className={cn(
                      "flex-1 py-2 rounded-lg text-sm font-medium border transition-colors",
                      metricType === "deals" ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground bg-background"
                    )}
                  >
                    Deal Count
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Account Owner</label>
                <select
                  value={selectedOwner}
                  onChange={(e) => setSelectedOwner(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background text-foreground px-3 py-2 text-sm"
                >
                  <option value="All Owners">All Owners</option>
                  {availableOwners.map((owner) => {
                    const name = `${owner.first_name} ${owner.last_name}`
                    return (
                      <option key={owner.id} value={name}>{name}</option>
                    )
                  })}
                </select>
              </div>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full mt-4 bg-primary text-primary-foreground py-3 rounded-lg text-sm font-medium"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* Primary Visualization: Pie Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card rounded-xl border border-border p-6 shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold text-foreground">
                Industry Distribution by {metricType === "revenue" ? "Revenue" : "Deal Count"}
              </h3>
              <span className="text-sm text-muted-foreground">
                Total: {metricType === "revenue" ? `$${(totalRevenue / 1000000).toFixed(2)}M` : `${totalDeals} deals`}
              </span>
            </div>

            <div className="flex flex-col lg:flex-row items-center gap-8">
              {/* Pie Chart */}
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 shrink-0">
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  {pieSlices.map((slice) => (
                    <path
                      key={slice.id}
                      d={describeArc(slice.startAngle, slice.endAngle)}
                      fill={slice.color}
                      className={cn(
                        "cursor-pointer transition-all duration-200",
                        selectedIndustry === slice.id ? "opacity-100" : selectedIndustry ? "opacity-40" : "opacity-90 hover:opacity-100"
                      )}
                      onClick={() => setSelectedIndustry(selectedIndustry === slice.id ? null : slice.id)}
                    />
                  ))}
                  {/* Center Circle */}
                  <circle cx="100" cy="100" r="50" fill="var(--card)" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground">{industryData.length}</p>
                    <p className="text-xs text-muted-foreground">Industries</p>
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="flex-1 w-full space-y-2">
                {pieSlices.map((slice) => (
                  <button
                    key={slice.id}
                    onClick={() => setSelectedIndustry(selectedIndustry === slice.id ? null : slice.id)}
                    className={cn(
                      "w-full flex items-center justify-between p-3 rounded-lg transition-all text-left",
                      selectedIndustry === slice.id
                        ? "bg-muted ring-2 ring-border"
                        : "hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded-xs shrink-0" style={{ backgroundColor: slice.color }} />
                      <div>
                        <p className="text-sm font-medium text-foreground">{slice.industry}</p>
                        <p className="text-xs text-muted-foreground">{slice.customers} customers</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-foreground">{formatValue(getMetricValue(slice))}</p>
                        <p className="text-xs text-muted-foreground">{slice.percentage.toFixed(1)}%</p>
                      </div>
                      <ChevronRight size={16} className={cn(
                        "text-muted-foreground transition-transform",
                        selectedIndustry === slice.id && "rotate-90"
                      )} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Insights Panel */}
          <div className="bg-card rounded-xl border border-border p-5 shadow-xs">
            <h3 className="text-base font-semibold text-foreground mb-4">Portfolio Insights</h3>
            <div className="space-y-4">
              {industryData.length > 0 ? (
                <>
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 rounded-full bg-emerald-500/20">
                        <TrendingUp size={14} className="text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-emerald-900 dark:text-emerald-100">Top Performer</p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                          {industryData[0].industry} accounts for {totalRevenue > 0 ? ((industryData[0].revenue / totalRevenue) * 100).toFixed(0) : 0}% of total revenue with strong performance.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 rounded-full bg-amber-500/20">
                        <PieChart size={14} className="text-amber-600 dark:text-amber-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-amber-900 dark:text-amber-100">Portfolio Diversity</p>
                        <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                          {industryData.length} active sectors identified. Average deal size across portfolio is {totalDeals > 0 ? formatCurrency(totalRevenue / totalDeals) : "$0"}.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 rounded-full bg-blue-500/20">
                        <Building2 size={14} className="text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Sector Opportunity</p>
                        <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                          {industryData[industryData.length - 1].industry} and other emerging sectors show potential for expansion and new account acquisition.
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">No insights available for this period.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Drill-Down Panel */}
        {selectedIndustryData && (
          <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between" style={{ borderLeftColor: selectedIndustryData.color, borderLeftWidth: 4 }}>
              <div>
                <h3 className="text-base font-semibold text-foreground">{selectedIndustryData.industry} Customers</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {selectedIndustryData.customers} customers · {formatValue(getMetricValue(selectedIndustryData))} · {selectedIndustryData.deals} deals
                </p>
              </div>
              <button
                onClick={() => setSelectedIndustry(null)}
                className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {selectedIndustryData.customerList.map((customer: any, index: number) => (
                  <div
                    key={`${customer.id}-${index}`}
                    className="p-4 rounded-lg border border-border bg-card hover:border-muted-foreground/30 hover:shadow-xs transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                          <Building2 size={16} className="text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground truncate max-w-[140px]">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">{customer.owner}</p>
                        </div>
                      </div>
                      {index === 0 && (
                        <div className="p-1 rounded-full bg-amber-500/20">
                          <Award size={12} className="text-amber-600 dark:text-amber-400" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Revenue</span>
                      <span className="font-semibold text-foreground">${(customer.revenue / 1000).toFixed(0)}K</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-1">
                      <span className="text-muted-foreground">Deals</span>
                      <span className="font-medium text-foreground">{customer.deals}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Top Industries Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {topIndustries.map((industry, index) => (
            <div
              key={industry.id}
              className="bg-card rounded-xl border border-border p-4 flex items-center gap-4 shadow-xs"
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                style={{ backgroundColor: industry.color }}
              >
                #{index + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{industry.industry}</p>
                <p className="text-lg font-semibold text-foreground">{formatValue(getMetricValue(industry))}</p>
                <p className="text-xs text-muted-foreground">{industry.customers} customers · {industry.deals} deals</p>
              </div>
            </div>
          ))}
        </div>

        {/* Collapsible Data Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
          >
            <h3 className="text-base font-semibold text-foreground">Industry Breakdown Table</h3>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="text-sm">{tableExpanded ? "Collapse" : "Expand"}</span>
              {tableExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          </button>

          {tableExpanded && (
            <div className="border-t border-border overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/40 border-b border-border">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Industry</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Customers</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Deals</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Revenue</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Avg Deal Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {industryData.map((industry) => (
                    <tr
                      key={industry.id}
                      className="hover:bg-muted/30 cursor-pointer transition-colors"
                      onClick={() => setSelectedIndustry(selectedIndustry === industry.id ? null : industry.id)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-xs" style={{ backgroundColor: industry.color }} />
                          <span className="text-sm font-medium text-foreground">{industry.industry}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-muted-foreground">{industry.customers}</td>
                      <td className="px-6 py-4 text-right text-sm text-muted-foreground">{industry.deals}</td>
                      <td className="px-6 py-4 text-right text-sm font-semibold text-foreground">
                        ${(industry.revenue / 1000).toFixed(0)}K
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-muted-foreground">
                        ${(industry.avgDealSize / 1000).toFixed(1)}K
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-muted/60 border-t-2 border-border">
                  <tr>
                    <td className="px-6 py-3 text-sm font-semibold text-foreground">Total</td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-foreground">{totalCustomers}</td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-foreground">{totalDeals}</td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-foreground">
                      ${(totalRevenue / 1000000).toFixed(2)}M
                    </td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-foreground">
                      ${((totalRevenue / totalDeals) / 1000).toFixed(1)}K
                    </td>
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
