"use client"

import { useState } from "react"
import {
  Download,
  ChevronDown,
  ChevronUp,
  User,
  Clock,
  ArrowRight,
  Search,
  UserCheck,
  RefreshCw,
  FileText,
  Shield,
  Calendar,
  Filter,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Types
interface AuditEntry {
  id: string
  timestamp: string
  user: string
  userAvatar: string
  actionType: "status_change" | "ownership_change" | "field_update"
  entityType: "Lead" | "Company" | "Deal" | "Contact"
  entityId: string
  entityName: string
  field: string
  oldValue: string
  newValue: string
  ipAddress?: string
}

// Sample audit data
const auditEntries: AuditEntry[] = [
  {
    id: "AUD-001",
    timestamp: "2025-01-28T14:32:15Z",
    user: "Sarah Johnson",
    userAvatar: "SJ",
    actionType: "status_change",
    entityType: "Lead",
    entityId: "LEAD-1042",
    entityName: "Acme Corp",
    field: "Status",
    oldValue: "Contacted",
    newValue: "Qualified",
  },
  {
    id: "AUD-002",
    timestamp: "2025-01-28T14:15:42Z",
    user: "John Smith",
    userAvatar: "JS",
    actionType: "ownership_change",
    entityType: "Lead",
    entityId: "LEAD-1038",
    entityName: "Tech Solutions",
    field: "Owner",
    oldValue: "Mike Chen",
    newValue: "John Smith",
  },
  {
    id: "AUD-003",
    timestamp: "2025-01-28T13:58:21Z",
    user: "Mike Chen",
    userAvatar: "MC",
    actionType: "field_update",
    entityType: "Lead",
    entityId: "LEAD-1035",
    entityName: "Global Industries",
    field: "Phone",
    oldValue: "+1 555-0100",
    newValue: "+1 555-0199",
  },
  {
    id: "AUD-004",
    timestamp: "2025-01-28T13:45:09Z",
    user: "Emily Davis",
    userAvatar: "ED",
    actionType: "status_change",
    entityType: "Lead",
    entityId: "LEAD-1032",
    entityName: "StartUp Ventures",
    field: "Status",
    oldValue: "New",
    newValue: "Contacted",
  },
  {
    id: "AUD-005",
    timestamp: "2025-01-28T13:22:33Z",
    user: "Alex Wilson",
    userAvatar: "AW",
    actionType: "ownership_change",
    entityType: "Lead",
    entityId: "LEAD-1028",
    entityName: "Enterprise Corp",
    field: "Owner",
    oldValue: "Sarah Johnson",
    newValue: "Alex Wilson",
  },
  {
    id: "AUD-006",
    timestamp: "2025-01-28T12:58:17Z",
    user: "Sarah Johnson",
    userAvatar: "SJ",
    actionType: "field_update",
    entityType: "Lead",
    entityId: "LEAD-1025",
    entityName: "Innovation Inc",
    field: "Email",
    oldValue: "contact@old.com",
    newValue: "info@innovation.com",
  },
  {
    id: "AUD-007",
    timestamp: "2025-01-28T12:34:56Z",
    user: "John Smith",
    userAvatar: "JS",
    actionType: "status_change",
    entityType: "Lead",
    entityId: "LEAD-1022",
    entityName: "Digital Dynamics",
    field: "Status",
    oldValue: "Qualified",
    newValue: "Converted",
  },
  {
    id: "AUD-008",
    timestamp: "2025-01-28T11:45:23Z",
    user: "Mike Chen",
    userAvatar: "MC",
    actionType: "field_update",
    entityType: "Company",
    entityId: "COMP-512",
    entityName: "Nexus Labs",
    field: "Industry",
    oldValue: "Technology",
    newValue: "SaaS",
  },
  {
    id: "AUD-009",
    timestamp: "2025-01-28T11:12:08Z",
    user: "Emily Davis",
    userAvatar: "ED",
    actionType: "status_change",
    entityType: "Lead",
    entityId: "LEAD-1018",
    entityName: "CloudFirst",
    field: "Status",
    oldValue: "Contacted",
    newValue: "Disqualified",
  },
  {
    id: "AUD-010",
    timestamp: "2025-01-28T10:45:34Z",
    user: "Alex Wilson",
    userAvatar: "AW",
    actionType: "ownership_change",
    entityType: "Deal",
    entityId: "DEAL-245",
    entityName: "Enterprise Deal Q1",
    field: "Owner",
    oldValue: "Emily Davis",
    newValue: "Alex Wilson",
  },
  {
    id: "AUD-011",
    timestamp: "2025-01-28T10:22:11Z",
    user: "Sarah Johnson",
    userAvatar: "SJ",
    actionType: "field_update",
    entityType: "Contact",
    entityId: "CONT-892",
    entityName: "John Doe",
    field: "Title",
    oldValue: "Manager",
    newValue: "Director",
  },
  {
    id: "AUD-012",
    timestamp: "2025-01-28T09:58:45Z",
    user: "John Smith",
    userAvatar: "JS",
    actionType: "status_change",
    entityType: "Lead",
    entityId: "LEAD-1015",
    entityName: "TechGrowth Inc",
    field: "Status",
    oldValue: "New",
    newValue: "Contacted",
  },
]

const savedViews = ["Default View", "Status Changes Only", "Ownership Changes", "Today's Activity", "My Actions"]
const users = ["All Users", "Sarah Johnson", "John Smith", "Mike Chen", "Emily Davis", "Alex Wilson"]
const actionTypes = ["All Actions", "Status Change", "Ownership Change", "Field Update"]
const dateRanges = ["Today", "Yesterday", "Last 7 Days", "Last 30 Days", "This Month", "Custom"]

const actionTypeConfig = {
  status_change: { label: "Status Change", icon: RefreshCw, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
  ownership_change: { label: "Ownership Change", icon: UserCheck, color: "text-purple-600", bg: "bg-purple-50", border: "border-purple-200" },
  field_update: { label: "Field Update", icon: FileText, color: "text-slate-600", bg: "bg-slate-50", border: "border-slate-200" },
}

export function AuditTrailReport() {
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Today")
  const [actionType, setActionType] = useState("All Actions")
  const [performedBy, setPerformedBy] = useState("All Users")
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  // Filter audit entries
  const filteredEntries = auditEntries.filter((entry) => {
    if (actionType !== "All Actions") {
      const typeMap: Record<string, string> = {
        "Status Change": "status_change",
        "Ownership Change": "ownership_change",
        "Field Update": "field_update",
      }
      if (entry.actionType !== typeMap[actionType]) return false
    }
    if (performedBy !== "All Users" && entry.user !== performedBy) return false
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      if (
        !entry.entityName.toLowerCase().includes(query) &&
        !entry.entityId.toLowerCase().includes(query) &&
        !entry.user.toLowerCase().includes(query)
      ) {
        return false
      }
    }
    return true
  })

  // Summary stats
  const summaryStats = {
    total: filteredEntries.length,
    mostCommon: (() => {
      const counts = filteredEntries.reduce((acc, entry) => {
        acc[entry.actionType] = (acc[entry.actionType] || 0) + 1
        return acc
      }, {} as Record<string, number>)
      const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
      return sorted[0] ? actionTypeConfig[sorted[0][0] as keyof typeof actionTypeConfig].label : "N/A"
    })(),
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return {
      date: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      time: date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    }
  }

  const toggleExpand = (id: string) => {
    setExpandedEntry(expandedEntry === id ? null : id)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 rounded-lg">
              <Shield size={20} className="text-slate-600" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Audit Trail</h1>
              <p className="text-sm text-slate-500">System-generated log of lead activity and changes</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Saved Views Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 bg-transparent">
                  <FileText size={16} />
                  {currentView}
                  <ChevronDown size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {savedViews.map((view) => (
                  <DropdownMenuItem key={view} onClick={() => setCurrentView(view)}>
                    {view}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Export */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="gap-2 bg-slate-900 text-white hover:bg-slate-800">
                  <Download size={16} />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>Export as CSV</DropdownMenuItem>
                <DropdownMenuItem>Export as PDF</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <Calendar size={14} />
                {dateRange}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {dateRanges.map((range) => (
                <DropdownMenuItem key={range} onClick={() => setDateRange(range)}>
                  {range}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Action Type */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <RefreshCw size={14} />
                {actionType}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {actionTypes.map((type) => (
                <DropdownMenuItem key={type} onClick={() => setActionType(type)}>
                  {type}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Performed By */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <User size={14} />
                {performedBy}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {users.map((user) => (
                <DropdownMenuItem key={user} onClick={() => setPerformedBy(user)}>
                  {user}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Search */}
          <div className="flex-1 max-w-xs relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search lead, company, or user..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>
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
          <ChevronDown size={16} />
        </Button>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-4 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)}>
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search lead, company, or user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-3 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            {/* Date Range */}
            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block">Date Range</label>
              <div className="flex flex-wrap gap-2">
                {dateRanges.map((range) => (
                  <button
                    key={range}
                    onClick={() => setDateRange(range)}
                    className={cn(
                      "px-3 py-2 text-sm rounded-lg border transition-colors",
                      dateRange === range
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200"
                    )}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Type */}
            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block">Action Type</label>
              <div className="flex flex-wrap gap-2">
                {actionTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setActionType(type)}
                    className={cn(
                      "px-3 py-2 text-sm rounded-lg border transition-colors",
                      actionType === type
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Performed By */}
            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block">Performed By</label>
              <div className="flex flex-wrap gap-2">
                {users.map((user) => (
                  <button
                    key={user}
                    onClick={() => setPerformedBy(user)}
                    className={cn(
                      "px-3 py-2 text-sm rounded-lg border transition-colors",
                      performedBy === user
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200"
                    )}
                  >
                    {user}
                  </button>
                ))}
              </div>
            </div>

            <Button className="w-full" onClick={() => setMobileFiltersOpen(false)}>
              Apply Filters
            </Button>
          </div>
        </div>
      )}

      <div className="p-4 md:p-6 space-y-6">
        {/* Summary Tiles - Minimal */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <p className="text-sm text-slate-500 mb-1">Total Actions Logged</p>
            <p className="text-2xl font-semibold text-slate-900 font-mono">{summaryStats.total}</p>
          </div>
          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <p className="text-sm text-slate-500 mb-1">Most Common Action</p>
            <p className="text-lg font-semibold text-slate-900">{summaryStats.mostCommon}</p>
          </div>
        </div>

        {/* Audit Log - Primary Element */}
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-slate-400" />
              <h3 className="font-semibold text-slate-900">Activity Log</h3>
              <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">Read-only</span>
            </div>
            <p className="text-xs text-slate-400 font-mono">Tamper-proof system log</p>
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Timestamp</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">User</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Action</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Record</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Change</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.map((entry) => {
                  const config = actionTypeConfig[entry.actionType]
                  const Icon = config.icon
                  const ts = formatTimestamp(entry.timestamp)
                  const isExpanded = expandedEntry === entry.id

                  return (
                    <>
                      <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Clock size={14} className="text-slate-400" />
                            <div>
                              <p className="text-sm font-mono text-slate-900">{ts.time}</p>
                              <p className="text-xs text-slate-400">{ts.date}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-medium text-slate-600">
                              {entry.userAvatar}
                            </div>
                            <span className="text-sm text-slate-900">{entry.user}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className={cn("inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium", config.bg, config.color, "border", config.border)}>
                            <Icon size={12} />
                            {config.label}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{entry.entityName}</p>
                            <p className="text-xs text-slate-400 font-mono">{entry.entityId} · {entry.entityType}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-slate-500">{entry.field}:</span>
                            <span className="px-1.5 py-0.5 bg-red-50 text-red-700 rounded text-xs font-mono">{entry.oldValue}</span>
                            <ArrowRight size={12} className="text-slate-300" />
                            <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs font-mono">{entry.newValue}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleExpand(entry.id)}
                            className="p-1 hover:bg-slate-100 rounded"
                          >
                            {isExpanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${entry.id}-expanded`}>
                          <td colSpan={6} className="px-4 py-3 bg-slate-50">
                            <div className="grid grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-xs text-slate-400 mb-1">Audit ID</p>
                                <p className="font-mono text-slate-700">{entry.id}</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-400 mb-1">Entity Type</p>
                                <p className="text-slate-700">{entry.entityType}</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-400 mb-1">Changed Field</p>
                                <p className="text-slate-700">{entry.field}</p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-400 mb-1">Full Timestamp</p>
                                <p className="font-mono text-slate-700">{entry.timestamp}</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-slate-100">
            {filteredEntries.map((entry) => {
              const config = actionTypeConfig[entry.actionType]
              const Icon = config.icon
              const ts = formatTimestamp(entry.timestamp)
              const isExpanded = expandedEntry === entry.id

              return (
                <div key={entry.id} className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-medium text-slate-600">
                        {entry.userAvatar}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{entry.user}</p>
                        <p className="text-xs text-slate-400 font-mono">{ts.time} · {ts.date}</p>
                      </div>
                    </div>
                    <div className={cn("inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium", config.bg, config.color, "border", config.border)}>
                      <Icon size={10} />
                      {config.label}
                    </div>
                  </div>

                  <div className="mb-2">
                    <p className="text-sm font-medium text-slate-900">{entry.entityName}</p>
                    <p className="text-xs text-slate-400 font-mono">{entry.entityId} · {entry.entityType}</p>
                  </div>

                  <div className="flex items-center gap-2 text-sm mb-3">
                    <span className="text-slate-500">{entry.field}:</span>
                    <span className="px-1.5 py-0.5 bg-red-50 text-red-700 rounded text-xs font-mono">{entry.oldValue}</span>
                    <ArrowRight size={12} className="text-slate-300" />
                    <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs font-mono">{entry.newValue}</span>
                  </div>

                  <button
                    onClick={() => toggleExpand(entry.id)}
                    className="text-xs text-slate-500 flex items-center gap-1"
                  >
                    {isExpanded ? "Hide details" : "Show details"}
                    {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-400 mb-1">Audit ID</p>
                        <p className="font-mono text-slate-700 text-xs">{entry.id}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 mb-1">Full Timestamp</p>
                        <p className="font-mono text-slate-700 text-xs">{entry.timestamp}</p>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {filteredEntries.length === 0 && (
            <div className="p-8 text-center">
              <Shield size={32} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">No audit entries found matching your filters</p>
            </div>
          )}

          {/* Load More */}
          {filteredEntries.length > 0 && (
            <div className="p-4 border-t border-slate-100 text-center">
              <Button variant="outline" size="sm" className="bg-transparent">
                Load More Entries
              </Button>
            </div>
          )}
        </div>

        {/* Tamper-proof Notice */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <Shield size={12} />
          <span>This audit trail is system-generated and read-only. All entries are tamper-proof.</span>
        </div>
      </div>
    </div>
  )
}
