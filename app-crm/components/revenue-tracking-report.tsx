"use client"

import React from "react"

import { useState } from "react"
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
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Company revenue data
const companyRevenueData = [
  { company: "Enterprise Corp", industry: "Technology", deals: 12, revenue: 456000, lastDealDate: "2025-01-15", owner: "Sarah Johnson" },
  { company: "Global Industries", industry: "Manufacturing", deals: 8, revenue: 324000, lastDealDate: "2025-01-12", owner: "Mike Chen" },
  { company: "Tech Solutions Ltd", industry: "SaaS", deals: 15, revenue: 287000, lastDealDate: "2025-01-18", owner: "Emily Davis" },
  { company: "Startup Ventures", industry: "Technology", deals: 6, revenue: 234000, lastDealDate: "2025-01-10", owner: "John Smith" },
  { company: "Finance Plus", industry: "Financial Services", deals: 4, revenue: 198000, lastDealDate: "2025-01-08", owner: "Sarah Johnson" },
  { company: "Healthcare Systems", industry: "Healthcare", deals: 5, revenue: 167000, lastDealDate: "2025-01-05", owner: "Mike Chen" },
  { company: "Retail Giants", industry: "Retail", deals: 7, revenue: 145000, lastDealDate: "2025-01-02", owner: "Emily Davis" },
  { company: "Energy Solutions", industry: "Energy", deals: 3, revenue: 123000, lastDealDate: "2024-12-28", owner: "John Smith" },
]

// Revenue trend data (monthly)
const revenueTrendData = [
  { month: "Jul", revenue: 298000 },
  { month: "Aug", revenue: 356000 },
  { month: "Sep", revenue: 389000 },
  { month: "Oct", revenue: 412000 },
  { month: "Nov", revenue: 445000 },
  { month: "Dec", revenue: 467000 },
  { month: "Jan", revenue: 489000 },
]

const savedViews = ["Default View", "Top Accounts", "By Industry", "This Quarter"]
const dateRanges = ["This Month", "This Quarter", "This Year", "Last 12 Months", "Custom"]
const industries = ["All Industries", "Technology", "SaaS", "Manufacturing", "Financial Services", "Healthcare", "Retail", "Energy"]
const owners = ["All Owners", "Sarah Johnson", "Mike Chen", "Emily Davis", "John Smith"]

// Calculate totals
const totalRevenue = companyRevenueData.reduce((sum, c) => sum + c.revenue, 0)
const totalCompanies = companyRevenueData.length
const avgRevenuePerCompany = totalRevenue / totalCompanies
const topAccountRevenue = companyRevenueData[0].revenue
const topAccountContribution = (topAccountRevenue / totalRevenue) * 100

// Top 5 accounts
const topAccounts = companyRevenueData.slice(0, 5)
const top5Revenue = topAccounts.reduce((sum, c) => sum + c.revenue, 0)
const top5Contribution = (top5Revenue / totalRevenue) * 100

export function RevenueTrackingReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("This Quarter")
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>(["All Industries"])
  const [selectedOwners, setSelectedOwners] = useState<string[]>(["All Owners"])
  const [companySearch, setCompanySearch] = useState("")
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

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

  // Chart calculations
  const maxCompanyRevenue = Math.max(...companyRevenueData.map((c) => c.revenue))
  const maxTrendRevenue = Math.max(...revenueTrendData.map((d) => d.revenue))
  const minTrendRevenue = Math.min(...revenueTrendData.map((d) => d.revenue))
  const trendRange = maxTrendRevenue - minTrendRevenue

  // Format currency
  const formatCurrency = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
    return `$${value}`
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="p-4 md:p-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900">Revenue Tracking</h1>
            <p className="text-sm text-slate-500 mt-1">
              Track closed-won revenue and top contributing accounts
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                  {currentView}
                  <ChevronDown size={16} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {savedViews.map((view) => (
                  <DropdownMenuItem
                    key={view}
                    onClick={() => setCurrentView(view)}
                    className={cn("cursor-pointer", view === currentView && "bg-slate-100 font-medium")}
                  >
                    {view === currentView && <Check size={16} className="mr-2" />}
                    {view !== currentView && <span className="mr-6" />}
                    {view}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Export Button */}
            <button
              onClick={() => alert("Exporting report...")}
              className="flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>

        {/* Sticky Filter Bar - Desktop */}
        <div className="hidden md:block sticky top-0 z-30 -mx-6 px-6 py-3 bg-white border-y border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Date Range */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <Calendar size={16} className="text-slate-400" />
                  {dateRange}
                  <ChevronDown size={14} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-40">
                {dateRanges.map((range) => (
                  <DropdownMenuItem
                    key={range}
                    onClick={() => setDateRange(range)}
                    className={cn("cursor-pointer", range === dateRange && "bg-slate-100 font-medium")}
                  >
                    {range}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Industry Multi-Select */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <Building2 size={16} className="text-slate-400" />
                  {selectedIndustries.includes("All Industries")
                    ? "All Industries"
                    : `${selectedIndustries.length} selected`}
                  <ChevronDown size={14} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                {industries.map((industry) => (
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
                        "mr-2 h-4 w-4 rounded border flex items-center justify-center",
                        selectedIndustries.includes(industry)
                          ? "bg-blue-600 border-blue-600"
                          : "border-slate-300"
                      )}
                    >
                      {selectedIndustries.includes(industry) && <Check size={12} className="text-white" />}
                    </div>
                    {industry}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Owner Multi-Select */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  {selectedOwners.includes("All Owners")
                    ? "All Owners"
                    : `${selectedOwners.length} selected`}
                  <ChevronDown size={14} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-44">
                {owners.map((owner) => (
                  <DropdownMenuItem
                    key={owner}
                    onClick={(e) => {
                      e.preventDefault()
                      toggleMultiSelect(owner, selectedOwners, setSelectedOwners, "All Owners")
                    }}
                    className="cursor-pointer"
                  >
                    <div
                      className={cn(
                        "mr-2 h-4 w-4 rounded border flex items-center justify-center",
                        selectedOwners.includes(owner) ? "bg-blue-600 border-blue-600" : "border-slate-300"
                      )}
                    >
                      {selectedOwners.includes(owner) && <Check size={12} className="text-white" />}
                    </div>
                    {owner}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Company Search */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search company..."
                value={companySearch}
                onChange={(e) => setCompanySearch(e.target.value)}
                className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg w-48 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Clear Filters */}
            {(!selectedIndustries.includes("All Industries") ||
              !selectedOwners.includes("All Owners") ||
              companySearch) && (
              <button
                onClick={() => {
                  setSelectedIndustries(["All Industries"])
                  setSelectedOwners(["All Owners"])
                  setCompanySearch("")
                }}
                className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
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
            className="flex items-center gap-2 w-full justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700"
          >
            <Filter size={16} />
            Filters
            {(!selectedIndustries.includes("All Industries") || !selectedOwners.includes("All Owners")) && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                {selectedIndustries.length + selectedOwners.length - 2}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Filters Bottom Sheet */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
            <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-900">Filters</h3>
                <button onClick={() => setMobileFiltersOpen(false)}>
                  <X size={20} className="text-slate-500" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Date Range */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Date Range</label>
                  <div className="flex flex-wrap gap-2">
                    {dateRanges.map((range) => (
                      <button
                        key={range}
                        onClick={() => setDateRange(range)}
                        className={cn(
                          "px-3 py-1.5 text-sm rounded-full border",
                          range === dateRange
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-200"
                        )}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Industry</label>
                  <div className="flex flex-wrap gap-2">
                    {industries.map((industry) => (
                      <button
                        key={industry}
                        onClick={() =>
                          toggleMultiSelect(industry, selectedIndustries, setSelectedIndustries, "All Industries")
                        }
                        className={cn(
                          "px-3 py-1.5 text-sm rounded-full border",
                          selectedIndustries.includes(industry)
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-200"
                        )}
                      >
                        {industry}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Owner */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Account Owner</label>
                  <div className="flex flex-wrap gap-2">
                    {owners.map((owner) => (
                      <button
                        key={owner}
                        onClick={() => toggleMultiSelect(owner, selectedOwners, setSelectedOwners, "All Owners")}
                        className={cn(
                          "px-3 py-1.5 text-sm rounded-full border",
                          selectedOwners.includes(owner)
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-200"
                        )}
                      >
                        {owner}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Company Search */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Company</label>
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search company..."
                      value={companySearch}
                      onChange={(e) => setCompanySearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setSelectedIndustries(["All Industries"])
                    setSelectedOwners(["All Owners"])
                    setCompanySearch("")
                  }}
                  className="flex-1 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setMobileFiltersOpen(false)}
                  className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg"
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
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">Total Revenue</span>
              <div className="p-2 bg-emerald-50 rounded-lg">
                <DollarSign size={18} className="text-emerald-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900">{formatCurrency(totalRevenue)}</span>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={14} className="text-emerald-500" />
                <span className="text-sm text-emerald-600 font-medium">+18.5%</span>
                <span className="text-xs text-slate-400">vs last period</span>
              </div>
            </div>
          </div>

          {/* Companies with Closed Deals */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">Companies with Deals</span>
              <div className="p-2 bg-blue-50 rounded-lg">
                <Building2 size={18} className="text-blue-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900">{totalCompanies}</span>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={14} className="text-emerald-500" />
                <span className="text-sm text-emerald-600 font-medium">+3</span>
                <span className="text-xs text-slate-400">new this period</span>
              </div>
            </div>
          </div>

          {/* Avg Revenue per Company */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">Avg Revenue / Company</span>
              <div className="p-2 bg-purple-50 rounded-lg">
                <PieChart size={18} className="text-purple-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900">{formatCurrency(avgRevenuePerCompany)}</span>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp size={14} className="text-emerald-500" />
                <span className="text-sm text-emerald-600 font-medium">+12.3%</span>
                <span className="text-xs text-slate-400">vs last period</span>
              </div>
            </div>
          </div>

          {/* Top Account Contribution */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">Top Account Share</span>
              <div className="p-2 bg-amber-50 rounded-lg">
                <TrendingUp size={18} className="text-amber-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-900">{topAccountContribution.toFixed(1)}%</span>
              <div className="mt-1">
                <span className="text-xs text-slate-500">{companyRevenueData[0].company}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Primary Chart - Revenue by Company */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Revenue by Company</h3>
              <p className="text-sm text-slate-500 mt-0.5">Total closed-won revenue sorted by value</p>
            </div>
          </div>

          {/* Vertical Bar Chart */}
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="flex items-end gap-4 h-64 px-4">
                {companyRevenueData.map((company, index) => {
                  const heightPercent = (company.revenue / maxCompanyRevenue) * 100
                  return (
                    <div key={company.company} className="flex-1 flex flex-col items-center group">
                      {/* Tooltip */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity mb-2 bg-slate-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                        {formatCurrency(company.revenue)}
                      </div>
                      {/* Bar */}
                      <div
                        className={cn(
                          "w-full rounded-t-lg transition-all duration-300 group-hover:opacity-80",
                          index === 0 ? "bg-emerald-500" : index < 3 ? "bg-emerald-400" : "bg-slate-300"
                        )}
                        style={{ height: `${heightPercent}%`, minHeight: "20px" }}
                      />
                      {/* Label */}
                      <div className="mt-3 text-center">
                        <p className="text-xs font-medium text-slate-700 truncate max-w-[80px]">
                          {company.company.split(" ")[0]}
                        </p>
                        <p className="text-xs text-slate-400">{formatCurrency(company.revenue)}</p>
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
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
            <div className="mb-6">
              <h3 className="text-base font-semibold text-slate-900">Revenue Trend Over Time</h3>
              <p className="text-sm text-slate-500 mt-0.5">Monthly closed-won revenue progression</p>
            </div>

            {/* Line Chart */}
            <div className="h-48 relative">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 bottom-6 w-12 flex flex-col justify-between text-xs text-slate-400">
                <span>{formatCurrency(maxTrendRevenue)}</span>
                <span>{formatCurrency((maxTrendRevenue + minTrendRevenue) / 2)}</span>
                <span>{formatCurrency(minTrendRevenue)}</span>
              </div>

              {/* Chart area */}
              <div className="ml-14 h-full relative">
                {/* Grid lines */}
                <div className="absolute inset-x-0 top-0 h-px bg-slate-100" />
                <div className="absolute inset-x-0 top-1/2 h-px bg-slate-100" />
                <div className="absolute inset-x-0 bottom-6 h-px bg-slate-200" />

                {/* Line and area */}
                <svg className="w-full h-[calc(100%-24px)]" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(16, 185, 129)" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="rgb(16, 185, 129)" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {/* Area */}
                  <path
                    d={`
                      M 0 ${100 - ((revenueTrendData[0].revenue - minTrendRevenue) / trendRange) * 100}%
                      ${revenueTrendData
                        .map((d, i) => {
                          const x = (i / (revenueTrendData.length - 1)) * 100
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
                  {/* Line */}
                  <path
                    d={`
                      M 0 ${100 - ((revenueTrendData[0].revenue - minTrendRevenue) / trendRange) * 100}%
                      ${revenueTrendData
                        .map((d, i) => {
                          const x = (i / (revenueTrendData.length - 1)) * 100
                          const y = 100 - ((d.revenue - minTrendRevenue) / trendRange) * 100
                          return `L ${x}% ${y}%`
                        })
                        .join(" ")}
                    `}
                    fill="none"
                    stroke="rgb(16, 185, 129)"
                    strokeWidth="2"
                  />
                  {/* Data points */}
                  {revenueTrendData.map((d, i) => {
                    const x = (i / (revenueTrendData.length - 1)) * 100
                    const y = 100 - ((d.revenue - minTrendRevenue) / trendRange) * 100
                    return (
                      <circle
                        key={d.month}
                        cx={`${x}%`}
                        cy={`${y}%`}
                        r="4"
                        fill="white"
                        stroke="rgb(16, 185, 129)"
                        strokeWidth="2"
                      />
                    )
                  })}
                </svg>

                {/* X-axis labels */}
                <div className="flex justify-between mt-2 text-xs text-slate-400">
                  {revenueTrendData.map((d) => (
                    <span key={d.month}>{d.month}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Top Accounts Summary Tiles */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">Top Accounts</h3>
              <p className="text-sm text-slate-500 mt-0.5">
                Top 5 contribute {top5Contribution.toFixed(0)}% of revenue
              </p>
            </div>

            <div className="space-y-3">
              {topAccounts.map((account, index) => (
                <div
                  key={account.company}
                  className={cn(
                    "p-3 rounded-lg border",
                    index === 0 ? "bg-emerald-50 border-emerald-200" : "bg-slate-50 border-slate-200"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                          index === 0
                            ? "bg-emerald-500 text-white"
                            : index < 3
                              ? "bg-slate-300 text-slate-700"
                              : "bg-slate-200 text-slate-600"
                        )}
                      >
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{account.company}</p>
                        <p className="text-xs text-slate-500">{account.deals} deals</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-slate-900">{formatCurrency(account.revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Insights Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Revenue Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-emerald-100 rounded">
                  <TrendingUp size={16} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-900">Strong concentration</p>
                  <p className="text-xs text-emerald-700 mt-1">
                    Top 5 accounts contribute {top5Contribution.toFixed(0)}% of total revenue. Consider diversification
                    strategies.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-blue-100 rounded">
                  <Building2 size={16} className="text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-blue-900">Technology leads</p>
                  <p className="text-xs text-blue-700 mt-1">
                    Technology sector accounts for highest revenue. SaaS companies showing strong deal velocity.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-amber-100 rounded">
                  <DollarSign size={16} className="text-amber-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-amber-900">Growth opportunity</p>
                  <p className="text-xs text-amber-700 mt-1">
                    Healthcare and Energy sectors have lower penetration. Potential for expansion and new account
                    acquisition.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Data Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">Company Revenue Details</h3>
              <span className="text-sm text-slate-500">({companyRevenueData.length} companies)</span>
            </div>
            {tableExpanded ? (
              <ChevronUp size={20} className="text-slate-400" />
            ) : (
              <ChevronDown size={20} className="text-slate-400" />
            )}
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200 overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Company
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Industry
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Deals Closed
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Total Revenue
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Last Deal Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Account Owner
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {companyRevenueData.map((company, index) => (
                    <tr key={company.company} className={cn("hover:bg-slate-50", index === 0 && "bg-emerald-50/50")}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {index === 0 && (
                            <span className="px-1.5 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-700 rounded">
                              Top
                            </span>
                          )}
                          <span className="font-medium text-slate-900">{company.company}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">{company.industry}</td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right font-medium">{company.deals}</td>
                      <td className="px-4 py-3 text-sm text-slate-900 text-right font-semibold">
                        {formatCurrency(company.revenue)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">{company.lastDealDate}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{company.owner}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100">
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-900">Total</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {companyRevenueData.reduce((sum, c) => sum + c.deals, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">{formatCurrency(totalRevenue)}</td>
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
