"use client"

import React from "react"

import { useState, useEffect } from "react"
import {
  DollarSign,
  TrendingUp,
  Building2,
  PieChart,
  Download,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Filter,
  Calendar,
  Search,
  Loader2,
} from "lucide-react"
import { reportsApi } from "@/lib/api/reports"
import { usersApi } from "@/lib/api/users"
import { customersApi } from "@/lib/api/customers"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"


export function RevenueTrackingReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("This Quarter")
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>(["All Industries"])
  const [selectedOwners, setSelectedOwners] = useState<string[]>(["All Owners"])
  const [customerSearch, setCustomerSearch] = useState("")
  const [tableExpanded, setTableExpanded] = useState(false)
  const [customStartDate, setCustomStartDate] = useState("")
  const [customEndDate, setCustomEndDate] = useState("")
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [loading, setLoading] = useState(true)
  const [availableOwners, setAvailableOwners] = useState<any[]>([])
  const [availableIndustries, setAvailableIndustries] = useState<string[]>(["All Industries"])
  const [reportData, setReportData] = useState<any>({
    customerRevenue: [],
    revenueTrend: [],
    totalRevenue: 0,
    totalCustomers: 0
  })

  // Predefined lists
  const savedViews = ["Default View", "Top Accounts", "By Industry", "This Quarter"]
  const dateRanges = ["This Month", "This Quarter", "This Year", "Last 12 Months", "Custom"]

  // Handle Saved Views selection
  useEffect(() => {
    if (currentView === "This Quarter") {
      setDateRange("This Quarter")
    } else if (currentView === "Default View") {
      setDateRange("This Quarter")
      setSelectedIndustries(["All Industries"])
      setSelectedOwners(["All Owners"])
    }
    // "Top Accounts" and "By Industry" could trigger different UI/sorting if needed
  }, [currentView])

  // Fetch filter data (owners and industries)
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [usersRes, industriesRes] = await Promise.all([
          usersApi.getAll(),
          customersApi.getIndustries()
        ])
        setAvailableOwners(usersRes.data)
        if (industriesRes.success) {
          setAvailableIndustries(["All Industries", ...industriesRes.data])
        }
      } catch (error) {
        toast.error("Failed to load filter data")
      }
    }
    fetchInitialData()
  }, [])

  // Fetch report data
  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true)
      try {
        const res = await reportsApi.getSalesReport({
          type: 'revenue-tracking' as any,
          dateRange: dateRange === "Custom" ? undefined : dateRange,
          startDate: dateRange === "Custom" ? customStartDate : undefined,
          endDate: dateRange === "Custom" ? customEndDate : undefined,
          owner: selectedOwners.includes("All Owners") ? undefined : selectedOwners,
          industries: selectedIndustries.includes("All Industries") ? undefined : selectedIndustries
        })
        setReportData(res.data)
      } catch (error) {
        toast.error("Failed to fetch revenue data")
      } finally {
        setLoading(false)
      }
    }

    if (dateRange !== "Custom" || (customStartDate && customEndDate)) {
      fetchReport()
    }
  }, [dateRange, selectedOwners, selectedIndustries, customStartDate, customEndDate])

  const { customerRevenue: customerRevenueData, revenueTrend: revenueTrendData, totalRevenue, totalCustomers: totalCustomers } = reportData

  // Filtered company data based on search
  const filteredCustomerData = customerRevenueData.filter((c: any) =>
    c.customer.toLowerCase().includes(customerSearch.toLowerCase())
  )

  // Derived calculations
  const avgRevenuePerCustomer = totalCustomers > 0 ? totalRevenue / totalCustomers : 0
  const topAccountRevenue = customerRevenueData.length > 0 ? customerRevenueData[0].revenue : 0
  const topAccountContribution = totalRevenue > 0 ? (topAccountRevenue / totalRevenue) * 100 : 0

  // Top 5 accounts
  const topAccounts = customerRevenueData.slice(0, 5)
  const top5Revenue = topAccounts.reduce((sum: number, c: any) => sum + c.revenue, 0)
  const top5Contribution = totalRevenue > 0 ? (top5Revenue / totalRevenue) * 100 : 0

  // Multi-select toggle
  const toggleMultiSelect = (
    value: string,
    selected: string[],
    setSelected: React.Dispatch<React.SetStateAction<string[]>>,
    allOption: string
  ) => {
    if (value === allOption) {
      setSelected([allOption])
    } else {
      const withoutAll = selected.filter((s) => s !== allOption)
      if (withoutAll.includes(value)) {
        const newSelection = withoutAll.filter((s) => s !== value)
        setSelected(newSelection.length === 0 ? [allOption] : newSelection)
      } else {
        setSelected([...withoutAll, value])
      }
    }
  }

  // Derived calculations
  const activeFilterCount = (selectedIndustries.includes("All Industries") ? 0 : selectedIndustries.length) +
    (selectedOwners.includes("All Owners") ? 0 : selectedOwners.length)

  const maxCustomerRevenue = customerRevenueData.length > 0 ? Math.max(...customerRevenueData.map((c: any) => c.revenue)) : 0
  const maxTrendRevenue = revenueTrendData.length > 0 ? Math.max(...revenueTrendData.map((d: any) => d.revenue)) : 0
  const minTrendRevenue = revenueTrendData.length > 0 ? Math.min(...revenueTrendData.map((d: any) => d.revenue)) : 0
  const trendRange = maxTrendRevenue - minTrendRevenue || 1

  // Format currency
  const formatCurrency = (value: number) => {
    if (!value) return "$0"
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
    return `$${value.toLocaleString()}`
  }

  return (
    <div className="min-h-screen bg-background relative">
      {loading && (
        <div className="absolute inset-0 bg-background/50 z-50 flex items-center justify-center backdrop-blur-[1px]">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      )}
      <div className="p-4 md:p-6 space-y-6">

        {/* Sticky Filter Bar - Desktop */}
        <div className="hidden md:block sticky top-0 z-30 -mx-6 px-6 py-3 bg-card border-y border-border shadow-sm">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Date Range */}
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
                    <Calendar size={16} className="text-muted-foreground" />
                    {dateRange}
                    <ChevronDown size={14} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-40">
                  {dateRanges.map((range) => (
                    <DropdownMenuItem
                      key={range}
                      onClick={() => setDateRange(range)}
                      className={cn("cursor-pointer", range === dateRange && "bg-muted font-bold")}
                    >
                      {range}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {dateRange === "Custom" && (
                <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-200">
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="px-2 py-1.5 text-xs border border-border bg-background text-foreground rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <span className="text-muted-foreground text-xs">to</span>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="px-2 py-1.5 text-xs border border-border bg-background text-foreground rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}
            </div>

            {/* Industry Multi-Select */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
                  <Building2 size={16} className="text-muted-foreground" />
                  {selectedIndustries.includes("All Industries")
                    ? "All Industries"
                    : `${selectedIndustries.length} selected`}
                  <ChevronDown size={14} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 overflow-y-auto max-h-[300px]">
                {availableIndustries.map((industry) => (
                  <DropdownMenuItem
                    key={industry}
                    onClick={(e) => {
                      e.preventDefault()
                      toggleMultiSelect(industry, selectedIndustries, setSelectedIndustries, "All Industries")
                    }}
                    className="cursor-pointer"
                  >
                    <div
                      className={cn(
                        "mr-2 h-4 w-4 rounded border flex items-center justify-center transition-colors",
                        selectedIndustries.includes(industry)
                          ? "bg-primary border-primary"
                          : "border-muted-foreground/30"
                      )}
                    >
                      {selectedIndustries.includes(industry) && <Check size={12} className="text-primary-foreground" />}
                    </div>
                    {industry}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Owner Multi-Select */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted">
                  {selectedOwners.includes("All Owners")
                    ? "All Owners"
                    : `${selectedOwners.length} owners`}
                  <ChevronDown size={14} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-44">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.preventDefault()
                    toggleMultiSelect("All Owners", selectedOwners, setSelectedOwners, "All Owners")
                  }}
                  className="cursor-pointer"
                >
                  <div
                    className={cn(
                      "mr-2 h-4 w-4 rounded border flex items-center justify-center transition-colors",
                      selectedOwners.includes("All Owners") ? "bg-primary border-primary" : "border-muted-foreground/30"
                    )}
                  >
                    {selectedOwners.includes("All Owners") && <Check size={12} className="text-primary-foreground" />}
                  </div>
                  All Owners
                </DropdownMenuItem>
                {availableOwners.map((owner) => {
                  const name = `${owner.first_name} ${owner.last_name}`
                  return (
                    <DropdownMenuItem
                      key={owner.id}
                      onClick={(e) => {
                        e.preventDefault()
                        toggleMultiSelect(name, selectedOwners, setSelectedOwners, "All Owners")
                      }}
                      className="cursor-pointer"
                    >
                      <div
                         className={cn(
                          "mr-2 h-4 w-4 rounded border flex items-center justify-center transition-colors",
                          selectedOwners.includes(name) ? "bg-primary border-primary" : "border-muted-foreground/30"
                        )}
                      >
                        {selectedOwners.includes(name) && <Check size={12} className="text-primary-foreground" />}
                      </div>
                      {name}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Customer Search */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search customer..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="pl-9 pr-3 py-2 text-sm border border-border bg-card text-foreground rounded-lg w-48 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Clear Filters */}
            {(!selectedIndustries.includes("All Industries") ||
              !selectedOwners.includes("All Owners") ||
              customerSearch) && (
                 <button
                  onClick={() => {
                    setSelectedIndustries(["All Industries"])
                    setSelectedOwners(["All Owners"])
                    setCustomerSearch("")
                  }}
                  className="flex items-center gap-1 text-muted-foreground text-sm hover:text-foreground"
                >
                  <X size={14} />
                  Clear
                </button>
              )}
          </div>
        </div>

        {/* Mobile Filter Button */}
        <div className="md:hidden">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 w-full justify-center rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground"
          >
            <Filter size={16} />
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary/10 text-primary rounded font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Filters Bottom Sheet */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
            <div className="absolute bottom-0 left-0 right-0 bg-card rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-foreground">Filters</h3>
                <button onClick={() => setMobileFiltersOpen(false)}>
                  <X size={20} className="text-muted-foreground" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Date Range */}
                 <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">Date Range</label>
                  <div className="flex flex-wrap gap-2">
                    {dateRanges.map((range) => (
                      <button
                        key={range}
                        onClick={() => setDateRange(range)}
                         className={cn(
                          "px-3 py-1.5 text-sm rounded-full border transition-colors",
                          range === dateRange
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-border"
                        )}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                  {dateRange === "Custom" && (
                    <div className="mt-3 grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
                       <div>
                        <label className="block text-[10px] uppercase font-bold text-muted-foreground/60 mb-1">Start Date</label>
                        <input
                          type="date"
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-muted-foreground/60 mb-1">End Date</label>
                        <input
                          type="date"
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">Industry</label>
                  <div className="flex flex-wrap gap-2">
                     {availableIndustries.map((industry) => (
                      <button
                        key={industry}
                        onClick={() =>
                          toggleMultiSelect(industry, selectedIndustries, setSelectedIndustries, "All Industries")
                        }
                        className={cn(
                          "px-3 py-1.5 text-sm rounded-full border transition-colors",
                          selectedIndustries.includes(industry)
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-border"
                        )}
                      >
                        {industry}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Owner */}
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">Account Owner</label>
                  <div className="flex flex-wrap gap-2">
                     <button
                      onClick={() => toggleMultiSelect("All Owners", selectedOwners, setSelectedOwners, "All Owners")}
                      className={cn(
                        "px-3 py-1.5 text-sm rounded-full border transition-colors",
                        selectedOwners.includes("All Owners")
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border"
                      )}
                    >
                      All Owners
                    </button>
                    {availableOwners.map((owner) => {
                      const name = `${owner.first_name} ${owner.last_name}`
                      return (
                        <button
                          key={owner.id}
                          onClick={() => toggleMultiSelect(name, selectedOwners, setSelectedOwners, "All Owners")}
                          className={cn(
                            "px-3 py-1.5 text-sm rounded-full border transition-colors",
                            selectedOwners.includes(name)
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border"
                          )}
                        >
                          {name}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Customer Search */}
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">Customer</label>
                   <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search customer..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                 <button
                  onClick={() => {
                    setSelectedIndustries(["All Industries"])
                    setSelectedOwners(["All Owners"])
                    setCustomerSearch("")
                  }}
                  className="flex-1 py-2.5 text-sm font-medium text-foreground border border-border bg-background rounded-lg"
                >
                  Clear All
                </button>
                 <button
                  onClick={() => setMobileFiltersOpen(false)}
                  className="flex-1 py-2.5 text-sm font-medium text-primary-foreground bg-primary rounded-lg shadow-lg shadow-primary/20"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Revenue */}
          <div className="bg-card rounded-xl border border-border p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Revenue</span>
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <DollarSign size={18} className="text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-foreground">{formatCurrency(totalRevenue)}</span>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={14} className="text-emerald-500" />
                <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">+18.5%</span>
                <span className="text-xs text-muted-foreground/60">vs last period</span>
              </div>
            </div>
          </div>

          {/* Customers with Closed Deals */}
          <div className="bg-card rounded-xl border border-border p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Customers with Deals</span>
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Building2 size={18} className="text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-foreground">{totalCustomers}</span>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={14} className="text-emerald-500" />
                <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">+3</span>
                <span className="text-xs text-muted-foreground/60">new this period</span>
              </div>
            </div>
          </div>

          {/* Avg Revenue per Customer */}
          <div className="bg-card rounded-xl border border-border p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Avg Revenue / Customer</span>
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <PieChart size={18} className="text-purple-600 dark:text-purple-400" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-foreground">{formatCurrency(avgRevenuePerCustomer)}</span>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={14} className="text-emerald-500" />
                <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">+12.3%</span>
                <span className="text-xs text-muted-foreground/60">vs last period</span>
              </div>
            </div>
          </div>

          {/* Top Account Contribution */}
          <div className="bg-card rounded-xl border border-border p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Top Account Share</span>
              <div className="p-2 bg-amber-500/10 rounded-lg">
                <TrendingUp size={18} className="text-amber-600 dark:text-amber-400" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-foreground">{topAccountContribution.toFixed(1)}%</span>
              <div className="mt-1">
                <span className="text-xs text-muted-foreground/60">
                  {customerRevenueData[0]?.customer || "No deals yet"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Primary Chart - Revenue by Customer */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">Revenue by Customer</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Total closed-won revenue sorted by value</p>
            </div>
          </div>

          {/* Vertical Bar Chart */}
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="flex items-end gap-4 h-64 px-4">
                {filteredCustomerData.map((customer: any, index: number) => {
                  const heightPercent = (customer.revenue / maxCustomerRevenue) * 100
                  return (
                    <div key={customer.customer} className="flex-1 flex flex-col items-center group">
                      {/* Tooltip */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity mb-2 bg-foreground text-background text-xs px-2 py-1 rounded whitespace-nowrap">
                        {formatCurrency(customer.revenue)}
                      </div>
                      {/* Bar */}
                      <div
                        className={cn(
                          "w-full rounded-t-lg transition-all duration-300 group-hover:opacity-80",
                          index === 0 ? "bg-emerald-500" : index < 3 ? "bg-emerald-400" : "bg-muted"
                        )}
                        style={{ height: `${heightPercent}%`, minHeight: "20px" }}
                      />
                      {/* Label */}
                      <div className="mt-3 text-center">
                        <p className="text-xs font-medium text-foreground truncate max-w-[80px]">
                          {customer.customer?.split(" ")[0] || "Customer"}
                        </p>
                        <p className="text-xs text-muted-foreground/60">{formatCurrency(customer.revenue)}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue Trend Over Time */}
          <div className="lg:col-span-2 bg-card rounded-xl border border-border p-5 shadow-xs">
            <div className="mb-6">
              <h3 className="text-base font-semibold text-foreground">Revenue Trend Over Time</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Monthly closed-won revenue progression</p>
            </div>

            {/* Line Chart */}
            <div className="h-48 relative">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 bottom-6 w-12 flex flex-col justify-between text-[10px] text-muted-foreground/60">
                <span>{formatCurrency(maxTrendRevenue)}</span>
                <span>{formatCurrency((maxTrendRevenue + minTrendRevenue) / 2)}</span>
                <span>{formatCurrency(minTrendRevenue)}</span>
              </div>

              {/* Chart area */}
              <div className="ml-14 h-full relative">
                {/* Grid lines */}
                <div className="absolute inset-x-0 top-0 h-px bg-border/50" />
                <div className="absolute inset-x-0 top-1/2 h-px bg-border/50" />
                <div className="absolute inset-x-0 bottom-6 h-px bg-border" />

                {/* Line and area */}
                <svg className="w-full h-[calc(100%-24px)]" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {/* Area */}
                  {revenueTrendData.length > 0 && (
                    <path
                      d={`
                        M 0 ${100 - ((revenueTrendData[0].revenue - minTrendRevenue) / trendRange) * 100}%
                        ${revenueTrendData
                          .map((d: any, i: number) => {
                            const x = revenueTrendData.length > 1 ? (i / (revenueTrendData.length - 1)) * 100 : 50
                            const y = 100 - ((d.revenue - minTrendRevenue) / trendRange) * 100
                            return `L ${x}% ${y}%`
                          })
                          .join(" ")}
                        L 100% 100%
                        L 0% 100%
                        Z
                      `}
                      fill="url(#revenueGradient)"
                    />
                  )}
                  {/* Line */}
                  {revenueTrendData.length > 0 && (
                    <path
                      d={`
                        M 0 ${100 - ((revenueTrendData[0].revenue - minTrendRevenue) / trendRange) * 100}%
                        ${revenueTrendData
                          .map((d: any, i: number) => {
                            const x = revenueTrendData.length > 1 ? (i / (revenueTrendData.length - 1)) * 100 : 50
                            const y = 100 - ((d.revenue - minTrendRevenue) / trendRange) * 100
                            return `L ${x}% ${y}%`
                          })
                          .join(" ")}
                      `}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="2"
                    />
                  )}
                  {/* Data points */}
                  {revenueTrendData.length > 0 && revenueTrendData.map((d: any, i: number) => {
                    const x = revenueTrendData.length > 1 ? (i / (revenueTrendData.length - 1)) * 100 : 50
                    const y = 100 - ((d.revenue - minTrendRevenue) / trendRange) * 100
                    return (
                      <circle
                        key={d.month}
                        cx={`${x}%`}
                        cy={`${y}%`}
                        r="4"
                        fill="var(--background)"
                        stroke="#3b82f6"
                        strokeWidth="2"
                      />
                    )
                  })}
                </svg>

                {/* X-axis labels */}
                <div className="flex justify-between mt-2 text-[10px] text-muted-foreground/60">
                  {revenueTrendData.map((d: any) => (
                    <span key={d.month}>{d.month}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Top Accounts Summary Tiles */}
          <div className="bg-card rounded-xl border border-border p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-foreground">Top Accounts</h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Top 5 contribute {top5Contribution.toFixed(0)}% of revenue
              </p>
            </div>

            <div className="space-y-3">
              {topAccounts.map((account, index) => (
                <div
                  key={account.customer}
                  className={cn(
                    "p-3 rounded-lg border",
                    index === 0 ? "bg-emerald-500/10 border-emerald-500/20" : "bg-muted/50 border-border"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold",
                          index === 0
                            ? "bg-emerald-500 text-white"
                            : index < 3
                              ? "bg-primary/20 text-primary"
                              : "bg-muted-foreground/20 text-muted-foreground"
                        )}
                      >
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">{account.customer}</p>
                        <p className="text-xs text-muted-foreground/60">{account.deals} deals</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-foreground">{formatCurrency(account.revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Insights Panel */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-xs">
          <h3 className="text-base font-semibold text-foreground mb-4">Revenue Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-emerald-500/20 rounded">
                  <TrendingUp size={16} className="text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-900 dark:text-emerald-100">Strong concentration</p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                    Top 5 accounts contribute {top5Contribution.toFixed(0)}% of total revenue. Consider diversification
                    strategies.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-primary/20 rounded">
                  <Building2 size={16} className="text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Technology leads</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Technology sector accounts for highest revenue. SaaS companies showing strong deal velocity.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-amber-500/20 rounded">
                  <DollarSign size={16} className="text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-100">Growth opportunity</p>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                    Healthcare and Energy sectors have lower penetration. Potential for expansion and new account
                    acquisition.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Data Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-foreground">Customer Revenue Details</h3>
              <span className="text-sm text-muted-foreground">({filteredCustomerData.length} customers)</span>
            </div>
            {tableExpanded ? (
              <ChevronUp size={20} className="text-muted-foreground" />
            ) : (
              <ChevronDown size={20} className="text-muted-foreground" />
            )}
          </button>

          {tableExpanded && (
            <div className="border-t border-border overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Industry
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Deals Closed
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Total Revenue
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Last Deal Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Account Owner
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCustomerData.map((customer: any, index: number) => (
                    <tr key={customer.customer} className={cn("hover:bg-muted/30 transition-colors", index === 0 && "bg-emerald-500/10")}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {index === 0 && customer.revenue > 0 && (
                            <span className="px-1.5 py-0.5 text-xs font-medium bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded">
                              Top
                            </span>
                          )}
                          <span className="font-medium text-foreground">{customer.customer}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{customer.industry}</td>
                      <td className="px-4 py-3 text-sm text-foreground text-right font-medium">{customer.deals}</td>
                      <td className="px-4 py-3 text-sm text-foreground text-right font-semibold">
                        {formatCurrency(customer.revenue)}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{customer.lastDealDate}</td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{customer.owner}</td>
                    </tr>
                  ))}
                  {filteredCustomerData.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                        No revenue data found for the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-muted/60 border-t border-border">
                  <tr>
                    <td className="px-4 py-3 font-semibold text-foreground">Total</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right font-semibold text-foreground">
                      {filteredCustomerData.reduce((sum: number, c: any) => sum + c.deals, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-foreground">{formatCurrency(filteredCustomerData.reduce((sum: number, c: any) => sum + c.revenue, 0))}</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3" />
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
