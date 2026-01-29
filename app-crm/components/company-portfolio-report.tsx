"use client"

import { useState } from "react"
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
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Industry data with companies
const industryData = [
  { 
    id: "technology",
    industry: "Technology", 
    companies: 24, 
    revenue: 1845000, 
    deals: 67, 
    avgDealSize: 27537,
    color: "#3b82f6",
    bgColor: "bg-blue-500",
    companyList: [
      { name: "Enterprise Corp", revenue: 456000, deals: 12, owner: "Sarah Johnson" },
      { name: "Tech Solutions Ltd", revenue: 387000, deals: 15, owner: "Mike Chen" },
      { name: "CloudFirst Systems", revenue: 298000, deals: 11, owner: "Sarah Johnson" },
      { name: "DataPro Inc", revenue: 234000, deals: 9, owner: "Emily Davis" },
      { name: "Startup Ventures", revenue: 189000, deals: 8, owner: "John Smith" },
      { name: "Innovation Labs", revenue: 156000, deals: 7, owner: "Mike Chen" },
      { name: "Digital Dynamics", revenue: 125000, deals: 5, owner: "Emily Davis" },
    ]
  },
  { 
    id: "saas",
    industry: "SaaS", 
    companies: 18, 
    revenue: 1287000, 
    deals: 52, 
    avgDealSize: 24750,
    color: "#6366f1",
    bgColor: "bg-indigo-500",
    companyList: [
      { name: "SaaSify Pro", revenue: 345000, deals: 14, owner: "Sarah Johnson" },
      { name: "CloudBase Inc", revenue: 287000, deals: 12, owner: "John Smith" },
      { name: "AppStream Ltd", revenue: 234000, deals: 10, owner: "Mike Chen" },
      { name: "Platform Plus", revenue: 198000, deals: 8, owner: "Emily Davis" },
      { name: "SubsCloud", revenue: 145000, deals: 5, owner: "Sarah Johnson" },
      { name: "AutoScale", revenue: 78000, deals: 3, owner: "John Smith" },
    ]
  },
  { 
    id: "financial",
    industry: "Financial Services", 
    companies: 12, 
    revenue: 956000, 
    deals: 34, 
    avgDealSize: 28118,
    color: "#10b981",
    bgColor: "bg-emerald-500",
    companyList: [
      { name: "CapitalGroup", revenue: 287000, deals: 9, owner: "Mike Chen" },
      { name: "FinanceFirst", revenue: 234000, deals: 8, owner: "Sarah Johnson" },
      { name: "InvestPro", revenue: 198000, deals: 7, owner: "Emily Davis" },
      { name: "WealthManage", revenue: 156000, deals: 6, owner: "John Smith" },
      { name: "SecureBank", revenue: 81000, deals: 4, owner: "Mike Chen" },
    ]
  },
  { 
    id: "healthcare",
    industry: "Healthcare", 
    companies: 9, 
    revenue: 634000, 
    deals: 38, 
    avgDealSize: 16684,
    color: "#8b5cf6",
    bgColor: "bg-purple-500",
    companyList: [
      { name: "MediCorp", revenue: 198000, deals: 12, owner: "Emily Davis" },
      { name: "HealthSystems", revenue: 167000, deals: 10, owner: "Sarah Johnson" },
      { name: "CareFirst", revenue: 134000, deals: 8, owner: "John Smith" },
      { name: "BioMed Inc", revenue: 89000, deals: 5, owner: "Mike Chen" },
      { name: "Wellness Pro", revenue: 46000, deals: 3, owner: "Emily Davis" },
    ]
  },
  { 
    id: "manufacturing",
    industry: "Manufacturing", 
    companies: 8, 
    revenue: 523000, 
    deals: 21, 
    avgDealSize: 24905,
    color: "#f59e0b",
    bgColor: "bg-amber-500",
    companyList: [
      { name: "Global Industries", revenue: 187000, deals: 7, owner: "John Smith" },
      { name: "ManufactPro", revenue: 145000, deals: 6, owner: "Mike Chen" },
      { name: "IndustrialMax", revenue: 112000, deals: 5, owner: "Sarah Johnson" },
      { name: "BuildCorp", revenue: 79000, deals: 3, owner: "Emily Davis" },
    ]
  },
  { 
    id: "retail",
    industry: "Retail", 
    companies: 6, 
    revenue: 412000, 
    deals: 25, 
    avgDealSize: 16480,
    color: "#ec4899",
    bgColor: "bg-pink-500",
    companyList: [
      { name: "RetailMax", revenue: 145000, deals: 9, owner: "Sarah Johnson" },
      { name: "ShopSmart", revenue: 112000, deals: 7, owner: "John Smith" },
      { name: "E-Commerce Plus", revenue: 89000, deals: 5, owner: "Mike Chen" },
      { name: "StoreFront", revenue: 66000, deals: 4, owner: "Emily Davis" },
    ]
  },
]

const savedViews = ["Default View", "Top Industries", "Revenue Focus", "Deal Volume"]
const ownerOptions = ["All Owners", "Sarah Johnson", "Mike Chen", "Emily Davis", "John Smith"]

// Calculate totals
const totalRevenue = industryData.reduce((sum, i) => sum + i.revenue, 0)
const totalCompanies = industryData.reduce((sum, i) => sum + i.companies, 0)
const totalDeals = industryData.reduce((sum, i) => sum + i.deals, 0)

export function CompanyPortfolioReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("This Year")
  const [metricType, setMetricType] = useState<"revenue" | "deals">("revenue")
  const [selectedOwner, setSelectedOwner] = useState("All Owners")
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null)
  const [tableExpanded, setTableExpanded] = useState(false)

  // Get metric value based on toggle
  const getMetricValue = (item: typeof industryData[0]) => {
    return metricType === "revenue" ? item.revenue : item.deals
  }

  const getTotal = () => {
    return metricType === "revenue" ? totalRevenue : totalDeals
  }

  const formatValue = (value: number) => {
    if (metricType === "revenue") {
      return value >= 1000000 ? `$${(value / 1000000).toFixed(2)}M` : `$${(value / 1000).toFixed(0)}K`
    }
    return value.toString()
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
    <div className="min-h-screen bg-slate-50/50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">Company Portfolio</h1>
            <p className="text-sm text-slate-500 mt-1">Industry-wise distribution of revenue and deals</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                  {currentView}
                  <ChevronDown size={16} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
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
            <button className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800">
              <Download size={16} />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Filter Bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        {/* Desktop Filters */}
        <div className="hidden md:flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                <Calendar size={16} />
                {dateRange}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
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
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-1">
            <button
              onClick={() => setMetricType("revenue")}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                metricType === "revenue" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              Revenue
            </button>
            <button
              onClick={() => setMetricType("deals")}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                metricType === "deals" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              Deal Count
            </button>
          </div>

          {/* Owner Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                <Users size={16} />
                {selectedOwner}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {ownerOptions.map((owner) => (
                <DropdownMenuItem key={owner} onClick={() => setSelectedOwner(owner)} className="cursor-pointer">
                  {owner === selectedOwner && <Check size={14} className="mr-2" />}
                  {owner !== selectedOwner && <span className="mr-6" />}
                  {owner}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Filter Button */}
        <div className="md:hidden">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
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
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-slate-900">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {["This Month", "This Quarter", "This Year", "Last Year", "All Time"].map((range) => (
                    <option key={range} value={range}>{range}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Metric</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setMetricType("revenue")}
                    className={cn(
                      "flex-1 py-2 rounded-lg text-sm font-medium border",
                      metricType === "revenue" ? "bg-slate-900 text-white border-slate-900" : "border-slate-200 text-slate-700"
                    )}
                  >
                    Revenue
                  </button>
                  <button
                    onClick={() => setMetricType("deals")}
                    className={cn(
                      "flex-1 py-2 rounded-lg text-sm font-medium border",
                      metricType === "deals" ? "bg-slate-900 text-white border-slate-900" : "border-slate-200 text-slate-700"
                    )}
                  >
                    Deal Count
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Account Owner</label>
                <select
                  value={selectedOwner}
                  onChange={(e) => setSelectedOwner(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {ownerOptions.map((owner) => (
                    <option key={owner} value={owner}>{owner}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full mt-4 bg-slate-900 text-white py-3 rounded-lg text-sm font-medium"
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
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold text-slate-900">
                Industry Distribution by {metricType === "revenue" ? "Revenue" : "Deal Count"}
              </h3>
              <span className="text-sm text-slate-500">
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
                  <circle cx="100" cy="100" r="50" fill="white" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-slate-900">{industryData.length}</p>
                    <p className="text-xs text-slate-500">Industries</p>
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
                        ? "bg-slate-100 ring-2 ring-slate-300" 
                        : "hover:bg-slate-50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: slice.color }} />
                      <div>
                        <p className="text-sm font-medium text-slate-800">{slice.industry}</p>
                        <p className="text-xs text-slate-500">{slice.companies} companies</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">{formatValue(getMetricValue(slice))}</p>
                        <p className="text-xs text-slate-500">{slice.percentage.toFixed(1)}%</p>
                      </div>
                      <ChevronRight size={16} className={cn(
                        "text-slate-400 transition-transform",
                        selectedIndustry === slice.id && "rotate-90"
                      )} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Insights Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Portfolio Insights</h3>
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-100">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 rounded-full bg-emerald-100">
                    <TrendingUp size={14} className="text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-emerald-800">Top Performer</p>
                    <p className="text-xs text-emerald-600 mt-1">
                      Technology accounts for {((industryData[0].revenue / totalRevenue) * 100).toFixed(0)}% of total revenue with strong growth trajectory.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-amber-50 border border-amber-100">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 rounded-full bg-amber-100">
                    <PieChart size={14} className="text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-amber-800">High Deal Volume</p>
                    <p className="text-xs text-amber-600 mt-1">
                      Healthcare has {industryData[3].deals} deals but lower average deal size (${(industryData[3].avgDealSize / 1000).toFixed(1)}K). Consider upselling.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 rounded-full bg-blue-100">
                    <Building2 size={14} className="text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-800">Growth Opportunity</p>
                    <p className="text-xs text-blue-600 mt-1">
                      Manufacturing shows steady growth over time. 8 companies with $523K revenue indicates expansion potential.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Drill-Down Panel */}
        {selectedIndustryData && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between" style={{ borderLeftColor: selectedIndustryData.color, borderLeftWidth: 4 }}>
              <div>
                <h3 className="text-base font-semibold text-slate-900">{selectedIndustryData.industry} Companies</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  {selectedIndustryData.companies} companies · {formatValue(getMetricValue(selectedIndustryData))} · {selectedIndustryData.deals} deals
                </p>
              </div>
              <button
                onClick={() => setSelectedIndustry(null)}
                className="p-2 hover:bg-slate-100 rounded-lg text-slate-500"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {selectedIndustryData.companyList.map((company, index) => (
                  <div 
                    key={company.name}
                    className="p-4 rounded-lg border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                          <Building2 size={16} className="text-slate-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900 truncate max-w-[140px]">{company.name}</p>
                          <p className="text-xs text-slate-500">{company.owner}</p>
                        </div>
                      </div>
                      {index === 0 && (
                        <div className="p-1 rounded-full bg-amber-100">
                          <Award size={12} className="text-amber-600" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500">Revenue</span>
                      <span className="font-semibold text-slate-900">${(company.revenue / 1000).toFixed(0)}K</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-1">
                      <span className="text-slate-500">Deals</span>
                      <span className="font-medium text-slate-700">{company.deals}</span>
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
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4"
            >
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                style={{ backgroundColor: industry.color }}
              >
                #{index + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{industry.industry}</p>
                <p className="text-lg font-semibold text-slate-900">{formatValue(getMetricValue(industry))}</p>
                <p className="text-xs text-slate-500">{industry.companies} companies · {industry.deals} deals</p>
              </div>
            </div>
          ))}
        </div>

        {/* Collapsible Data Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <button
            onClick={() => setTableExpanded(!tableExpanded)}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <h3 className="text-base font-semibold text-slate-900">Industry Breakdown Table</h3>
            <div className="flex items-center gap-2 text-slate-500">
              <span className="text-sm">{tableExpanded ? "Collapse" : "Expand"}</span>
              {tableExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200 overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Industry</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Companies</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Deals</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Revenue</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">Avg Deal Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {industryData.map((industry) => (
                    <tr 
                      key={industry.id} 
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                      onClick={() => setSelectedIndustry(selectedIndustry === industry.id ? null : industry.id)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: industry.color }} />
                          <span className="text-sm font-medium text-slate-900">{industry.industry}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-slate-700">{industry.companies}</td>
                      <td className="px-6 py-4 text-right text-sm text-slate-700">{industry.deals}</td>
                      <td className="px-6 py-4 text-right text-sm font-semibold text-slate-900">
                        ${(industry.revenue / 1000).toFixed(0)}K
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-slate-700">
                        ${(industry.avgDealSize / 1000).toFixed(1)}K
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                  <tr>
                    <td className="px-6 py-3 text-sm font-semibold text-slate-900">Total</td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-slate-900">{totalCompanies}</td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-slate-900">{totalDeals}</td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                      ${(totalRevenue / 1000000).toFixed(2)}M
                    </td>
                    <td className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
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
