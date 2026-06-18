"use client"

import { useState } from "react"
import {
  Building2,
  Clock,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  Check,
  X,
  Filter,
  Calendar,
  User,
  Briefcase,
  AlertCircle,
  Lightbulb,
  RefreshCw,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { reportsApi } from "@/lib/api/reports"
import { useEffect, useCallback } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from "recharts"

// Insights logic helper
const generateInsights = (data: any) => {
  if (!data) return []

  const insights = []

  const totalInactive = data.inactive30_60 + data.inactive61_90 + data.inactive90Plus
  const percent90 = data.totalActive > 0 ? ((data.inactive90Plus / data.totalActive) * 100).toFixed(0) : 0

  if (data.inactive90Plus > 0) {
    insights.push({
      type: "warning" as const,
      title: `${percent90}% of accounts inactive 90+ days`,
      description: `${data.inactive90Plus} customers have had no interaction for over 90 days. Consider prioritizing these for re-engagement.`,
    })
  }

  insights.push({
    type: "info" as const,
    title: "Re-engagement Opportunity",
    description: `We found ${totalInactive} accounts with no activity in over 30 days. Regular contact can prevent churn.`,
  })

  if (totalInactive > 0) {
    insights.push({
      type: "success" as const,
      title: "Data Updated",
      description: "Successfully fetched the latest activity logs for your portfolio.",
    })
  }

  return insights
}

export function CustomerAgingReport() {
  const [dateRange, setDateRange] = useState("Last 90 Days")
  const [selectedOwners, setSelectedOwners] = useState<string[]>([])
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([])
  const [tableExpanded, setTableExpanded] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [availableOwners, setAvailableOwners] = useState<any[]>([])
  const [availableIndustries, setAvailableIndustries] = useState<string[]>([])

  const fetchFilters = useCallback(async () => {
    try {
      const [ownersRes, industriesRes] = await Promise.all([
        reportsApi.getSalesReport({ type: 'customer-owners' }),
        reportsApi.getSalesReport({ type: 'customer-industries' })
      ])
      if (ownersRes.success) setAvailableOwners(ownersRes.data)
      if (industriesRes.success) setAvailableIndustries(industriesRes.data)
    } catch (error) {
      console.error("Failed to fetch filters:", error)
    }
  }, [])

  const fetchReport = useCallback(async () => {
    setLoading(true)
    try {
      const response = await reportsApi.getSalesReport({
        type: 'customer-aging',
        owner: selectedOwners,
        industries: selectedIndustries,
        dateRange: dateRange,
      })
      if (response.success) {
        setData(response.data)
      }
    } catch (error) {
      console.error("Failed to fetch aging report:", error)
    } finally {
      setLoading(false)
    }
  }, [selectedOwners, selectedIndustries, dateRange])

  useEffect(() => {
    fetchFilters()
  }, [fetchFilters])

  useEffect(() => {
    fetchReport()
  }, [fetchReport])

  const toggleOwner = (owner: string) => {
    setSelectedOwners(prev =>
      prev.includes(owner) ? prev.filter(o => o !== owner) : [...prev, owner]
    )
  }

  const toggleIndustry = (industry: string) => {
    setSelectedIndustries(prev =>
      prev.includes(industry) ? prev.filter(i => i !== industry) : [...prev, industry]
    )
  }

  const clearFilters = () => {
    setDateRange("Last 90 Days")
    setSelectedOwners([])
    setSelectedIndustries([])
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    )
  }

  const totalActive = data?.totalActive || 0
  const inactive30_60 = data?.inactive30_60 || 0
  const inactive61_90 = data?.inactive61_90 || 0
  const inactive90Plus = data?.inactive90Plus || 0
  const inactivityData = data?.buckets || []
  const ownerInactivityData = data?.byOwner || []
  const inactivityTrendData = data?.trend || []
  const inactiveCustomers = data?.customers || data?.companies || []
  const insights = generateInsights(data)
  const maxOwnerCount = Math.max(...ownerInactivityData.map((o: any) => o.count), 1)

  const dateRanges = ["Last 30 Days", "Last 60 Days", "Last 90 Days", "Last 6 Months", "Last Year", "Custom"]
  const owners = availableOwners.map(o => o.name)
  const industries = availableIndustries

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Sticky Filter Bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        {/* Desktop Filters */}
        <div className="hidden md:flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors">
                <Calendar size={16} />
                {dateRange}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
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

          {/* Account Owner Multi-Select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors">
                <User size={16} />
                {selectedOwners.length === 0 ? "All Owners" : `${selectedOwners.length} Owner${selectedOwners.length > 1 ? "s" : ""}`}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {owners.map((owner) => (
                <DropdownMenuItem
                  key={owner}
                  onClick={(e) => { e.preventDefault(); toggleOwner(owner); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                    selectedOwners.includes(owner) ? "bg-slate-900 border-slate-900" : "border-slate-300"
                  )}>
                    {selectedOwners.includes(owner) && <Check size={12} className="text-white" />}
                  </div>
                  {owner}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Industry Multi-Select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors">
                <Briefcase size={16} />
                {selectedIndustries.length === 0 ? "All Industries" : `${selectedIndustries.length} Industr${selectedIndustries.length > 1 ? "ies" : "y"}`}
                <ChevronDown size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {industries.map((industry) => (
                <DropdownMenuItem
                  key={industry}
                  onClick={(e) => { e.preventDefault(); toggleIndustry(industry); }}
                  className="cursor-pointer"
                >
                  <div className={cn(
                    "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                    selectedIndustries.includes(industry) ? "bg-slate-900 border-slate-900" : "border-slate-300"
                  )}>
                    {selectedIndustries.includes(industry) && <Check size={12} className="text-white" />}
                  </div>
                  {industry}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Clear Filters */}
          {(selectedOwners.length > 0 || selectedIndustries.length > 0) && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 px-3 py-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
            >
              <X size={14} />
              Clear
            </button>
          )}
        </div>

        {/* Mobile Filter Button */}
        <div className="md:hidden">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 bg-slate-100 rounded-lg w-full justify-center"
          >
            <Filter size={16} />
            Filters
            {(selectedOwners.length > 0 || selectedIndustries.length > 0) && (
              <span className="bg-slate-900 text-white text-xs px-1.5 py-0.5 rounded-full">
                {selectedOwners.length + selectedIndustries.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            {/* Date Range */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Date Range</label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {dateRanges.map((range) => (
                  <option key={range} value={range}>{range}</option>
                ))}
              </select>
            </div>

            {/* Account Owner */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Account Owner</label>
              <div className="space-y-2">
                {owners.map((owner) => (
                  <label key={owner} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedOwners.includes(owner)}
                      onChange={() => toggleOwner(owner)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-sm text-slate-700">{owner}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Industry */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Industry</label>
              <div className="space-y-2">
                {industries.map((industry) => (
                  <label key={industry} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIndustries.includes(industry)}
                      onChange={() => toggleIndustry(industry)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-sm text-slate-700">{industry}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={clearFilters}
                className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg"
              >
                Clear All
              </button>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500">Total Active Customers</span>
              <div className="p-2 bg-slate-100 rounded-lg">
                <Building2 size={18} className="text-slate-600" />
              </div>
            </div>
            <p className="text-2xl font-semibold text-slate-900">{totalActive}</p>
            <div className="flex items-center gap-1 mt-1">
              <TrendingUp size={14} className="text-emerald-500" />
              <span className="text-xs text-emerald-600">+5.2% from last month</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500">Inactive 30-60 Days</span>
              <div className="p-2 bg-slate-100 rounded-lg">
                <Clock size={18} className="text-slate-500" />
              </div>
            </div>
            <p className="text-2xl font-semibold text-slate-700">{inactive30_60}</p>
            <p className="text-xs text-slate-400 mt-1">{((inactive30_60 / totalActive) * 100).toFixed(1)}% of portfolio</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500">Inactive 61-90 Days</span>
              <div className="p-2 bg-amber-50 rounded-lg">
                <Clock size={18} className="text-amber-600" />
              </div>
            </div>
            <p className="text-2xl font-semibold text-amber-600">{inactive61_90}</p>
            <p className="text-xs text-slate-400 mt-1">{((inactive61_90 / totalActive) * 100).toFixed(1)}% of portfolio</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500">Inactive 90+ Days</span>
              <div className="p-2 bg-red-50 rounded-lg">
                <AlertCircle size={18} className="text-red-500" />
              </div>
            </div>
            <p className="text-2xl font-semibold text-red-600">{inactive90Plus}</p>
            <div className="flex items-center gap-1 mt-1">
              <TrendingDown size={14} className="text-red-500" />
              <span className="text-xs text-red-600">+2 from last month</span>
            </div>
          </div>
        </div>

        {/* Primary Chart + Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customer Inactivity Distribution Bar Chart */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Customer Inactivity Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inactivityData} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "12px" }}
                    formatter={(value: number) => [`${value} customers`, "Count"]}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {inactivityData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 mt-4 pt-4 border-t border-slate-100">
              {inactivityData.map((item: any) => (
                <div key={item.bucket} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: item.color }} />
                  <span className="text-xs text-slate-600">{item.bucket}: {item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Insights Panel */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb size={18} className="text-amber-500" />
              <h3 className="text-sm font-semibold text-slate-900">Aging Insights</h3>
            </div>
            <div className="space-y-3">
              {insights.map((insight, index) => (
                <div
                  key={index}
                  className={cn(
                    "p-3 rounded-lg border",
                    insight.type === "warning" && "bg-amber-50 border-amber-200",
                    insight.type === "info" && "bg-blue-50 border-blue-200",
                    insight.type === "success" && "bg-emerald-50 border-emerald-200"
                  )}
                >
                  <p className={cn(
                    "text-sm font-medium",
                    insight.type === "warning" && "text-amber-800",
                    insight.type === "info" && "text-blue-800",
                    insight.type === "success" && "text-emerald-800"
                  )}>
                    {insight.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{insight.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Inactive Accounts by Owner */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Inactive Accounts by Owner</h3>
            <div className="space-y-3">
              {ownerInactivityData.map((owner: any) => (
                <div key={owner.owner} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-medium text-slate-600">
                    {owner.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-slate-700 truncate">{owner.owner}</span>
                      <span className="text-sm font-medium text-slate-900">{owner.count}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-500 rounded-full transition-all"
                        style={{ width: `${(owner.count / maxOwnerCount) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Inactivity Trend Over Time */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Inactivity Trend Over Time</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={inactivityTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "12px" }}
                  />
                  <Line type="monotone" dataKey="inactive30" name="30-60 Days" stroke="#94a3b8" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="inactive60" name="61-90 Days" stroke="#64748b" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="inactive90" name="90+ Days" stroke="#475569" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 mt-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-3 h-0.5 bg-slate-400" />
                <span className="text-xs text-slate-600">30-60 Days</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-0.5 bg-slate-500" />
                <span className="text-xs text-slate-600">61-90 Days</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-0.5 bg-slate-700" />
                <span className="text-xs text-slate-600">90+ Days</span>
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
              <RefreshCw size={18} className="text-slate-400" />
              <span className="text-sm font-semibold text-slate-900">Inactive Customers</span>
              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {inactiveCustomers.length} customers
              </span>
            </div>
            {tableExpanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </button>

          {tableExpanded && (
            <div className="border-t border-slate-200 overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">Customer</th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">Industry</th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">Account Owner</th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">Last Interaction</th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">Last Date</th>
                    <th className="text-right text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3">Days Inactive</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inactiveCustomers.map((customerObj: any) => {
                    const customerName = customerObj.customer || customerObj.company;
                    return (
                      <tr
                        key={customerObj.id}
                        className={cn(
                          "hover:bg-slate-50 transition-colors",
                          customerObj.daysInactive >= 90 && "bg-red-50/50"
                        )}
                      >
                        <td className="px-4 py-3">
                          <span className="text-sm font-medium text-slate-900">{customerName}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-slate-600">{customerObj.industry}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-slate-600">{customerObj.owner}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded">{customerObj.lastType}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-slate-500">{customerObj.lastDate}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={cn(
                            "text-sm font-medium px-2 py-1 rounded",
                            customerObj.daysInactive >= 90 ? "bg-red-100 text-red-700" :
                              customerObj.daysInactive >= 61 ? "bg-amber-100 text-amber-700" :
                                "bg-slate-100 text-slate-700"
                          )}>
                            {customerObj.daysInactive} days
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
