"use client"

import { useState, useEffect, useCallback } from "react"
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
  History,
  HardDrive,
  Activity,
  Building2,
  Zap,
  Settings,
  Layout,
  Tag,
  Briefcase,
  CheckCircle2
} from "lucide-react"
import { Fragment } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import { auditApi, type AuditLog } from "@/lib/api/audit"
import { format as formatDate } from "date-fns"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"

// Config types and data
const savedViews = ["Default View", "Status Changes Only", "Ownership Changes", "Today's Activity", "My Actions"]
const users = ["All Users", "Sarah Johnson", "John Smith", "Mike Chen", "Emily Davis", "Alex Wilson"]
const actionTypes = ["All Actions", "Create", "Update", "Delete", "Convert", "Restore", "Export", "Bulk Delete", "API Security"]
const dateRanges = ["Today", "Yesterday", "Last 7 Days", "Last 30 Days", "This Month", "Custom"]

const actionTypeConfig: Record<string, any> = {
  UPDATE: { label: "Update", icon: RefreshCw, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/40", border: "border-blue-200 dark:border-blue-800" },
  CREATE: { label: "Create", icon: UserCheck, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/40", border: "border-emerald-200 dark:border-emerald-800" },
  DELETE: { label: "Delete", icon: X, color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-950/40", border: "border-red-200 dark:border-red-800" },
  CONVERT: { label: "Convert", icon: History, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-950/40", border: "border-purple-200 dark:border-purple-800" },
  RESTORE: { label: "Restore", icon: RefreshCw, color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-950/40", border: "border-indigo-200 dark:border-indigo-800" },
  EXPORT: { label: "Export", icon: Download, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/40", border: "border-amber-200 dark:border-amber-800" },
  BULK_DELETE: { label: "Bulk Delete", icon: X, color: "text-rose-600 dark:text-rose-400", bg: "bg-rose-50 dark:bg-rose-950/40", border: "border-rose-200 dark:border-rose-800" },
  API_SECURITY_ALERT: { label: "API Alert", icon: Shield, color: "text-red-700 dark:text-red-300", bg: "bg-red-100 dark:bg-red-950/60", border: "border-red-300 dark:border-red-800" },
  ROTATE_API_KEY: { label: "API Key Rotate", icon: RefreshCw, color: "text-blue-700 dark:text-blue-300", bg: "bg-blue-100 dark:bg-blue-950/60", border: "border-blue-300 dark:border-blue-800" },
}

const entityTypeConfig: Record<string, any> = {
  leads: { label: "Lead", icon: User, color: "text-amber-600 dark:text-amber-400" },
  contacts: { label: "Contact", icon: UserCheck, color: "text-indigo-600 dark:text-indigo-400" },
  companies: { label: "Company", icon: Building2, color: "text-cyan-600 dark:text-cyan-400" },
  deals: { label: "Deal", icon: Zap, color: "text-emerald-600 dark:text-emerald-400" },
  tasks: { label: "Task", icon: CheckCircle2, color: "text-blue-600 dark:text-blue-400" },
  users: { label: "User", icon: User, color: "text-muted-foreground" },
  contact_lists: { label: "Contact List", icon: Layout, color: "text-purple-600 dark:text-purple-400" },
  custom_field_definitions: { label: "Field", icon: Settings, color: "text-rose-600 dark:text-rose-400" },
  notes: { label: "Note", icon: FileText, color: "text-muted-foreground" },
  files: { label: "File", icon: HardDrive, color: "text-muted-foreground" },
  products: { label: "Product", icon: Briefcase, color: "text-indigo-500 dark:text-indigo-400" },
  pipelines: { label: "Pipeline", icon: Layout, color: "text-blue-500 dark:text-blue-400" },
  pipeline_stages: { label: "Stage", icon: Layout, color: "text-violet-500 dark:text-violet-400" },
  tags: { label: "Tag", icon: Tag, color: "text-muted-foreground" },
  tenants: { label: "System/Tenant", icon: Shield, color: "text-muted-foreground" },
}

export function AuditLogsReport() {
  const [entries, setEntries] = useState<AuditLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [totalCount, setTotalCount] = useState(0)
  const [currentView, setCurrentView] = useState("Default View")
  const [dateRange, setDateRange] = useState("Today")
  const [actionType, setActionType] = useState("All Actions")
  const [performedBy, setPerformedBy] = useState("All Users")
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const fetchLogs = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await auditApi.getAll({
        action: actionType !== "All Actions" ? actionType.toUpperCase() : undefined,
        user_id: performedBy !== "All Users" ? performedBy : undefined,
        search: searchQuery || undefined,
        limit: 50
      })
      if (res.success) {
        setEntries(res.data)
        setTotalCount(res.count)
      }
    } catch (error) {
      console.error("Error fetching audit logs:", error)
      toast.error("Failed to load audit logs")
    } finally {
      setIsLoading(false)
    }
  }, [actionType, performedBy, searchQuery])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs()
    }, 500)
    return () => clearTimeout(timer)
  }, [fetchLogs])

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return {
      date: formatDate(date, "MMM d, yyyy"),
      time: formatDate(date, "HH:mm:ss"),
    }
  }

  const getDeltas = (entry: AuditLog) => {
    const changes: { field: string; old: any; new: any }[] = []
    const oldVals = entry.old_values || {}
    const newVals = entry.new_values || {}

    // Get unique keys that are not system fields
    const allKeys = Array.from(new Set([...Object.keys(oldVals), ...Object.keys(newVals)]))
      .filter(k => !['id', 'tenant_id', 'created_at', 'updated_at', 'last_modified', 'is_deleted', 'deleted_at'].includes(k))

    allKeys.forEach(key => {
      const oldV = oldVals[key]
      const newV = newVals[key]

      // Only consider it a change if stringified values differ
      if (JSON.stringify(oldV) !== JSON.stringify(newV)) {
        changes.push({
          field: key.replace(/_/g, ' '),
          old: oldV,
          new: newV
        })
      }
    })
    return changes
  }

  const renderChanges = (entry: AuditLog) => {
    const changes = getDeltas(entry)

    if (changes.length === 0) {
      if (entry.action === 'CREATE') return <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">Record Created</span>
      if (entry.action === 'DELETE') return <span className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded border border-red-200 dark:border-red-800">Record Deleted</span>
      if (entry.action === 'EXPORT') {
        const vals = entry.new_values || {}
        return <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
          Exported {vals.record_count || 0} Records ({vals.format || 'JSON'})
        </span>
      }
      if (entry.action === 'BULK_DELETE') {
        const vals = entry.new_values || {}
        return <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800">
          Bulk Deleted {vals.count || 0} Records
        </span>
      }
      return <span className="text-muted-foreground text-xs italic">No relevant data changes</span>
    }

    return (
      <div className="flex flex-col gap-1.5">
        {changes.slice(0, 2).map((change, i) => (
          <div key={i} className="flex items-center gap-2 text-[11px]">
            <span className="text-muted-foreground font-medium capitalize min-w-[70px] truncate">{change.field}:</span>
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span className="px-1.5 py-0.5 bg-muted/50 text-muted-foreground rounded border border-border truncate max-w-[120px]" title={String(change.old)}>
                {change.old === null || change.old === undefined || change.old === '' ? '—' : String(change.old)}
              </span>
              <ArrowRight size={10} className="text-muted-foreground/60 flex-shrink-0" />
              <span className="px-1.5 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded border border-blue-500/30 font-bold truncate max-w-[120px]" title={String(change.new)}>
                {change.new === null || change.new === undefined || change.new === '' ? '—' : String(change.new)}
              </span>
            </div>
          </div>
        ))}
        {changes.length > 2 && (
          <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold ml-[70px]">+{changes.length - 2} more fields</span>
        )}
      </div>
    )
  }

  const toggleExpand = (id: string) => {
    setExpandedEntry(expandedEntry === id ? null : id)
  }

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Sticky Filter Bar - Desktop */}
      <div className="hidden md:block sticky top-0 z-30 bg-card border-b border-border px-6 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-background border-border text-foreground hover:bg-muted/50">
                <Calendar size={14} className="text-muted-foreground" />
                {dateRange}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-card border-border text-card-foreground">
              {dateRanges.map((range) => (
                <DropdownMenuItem key={range} onClick={() => setDateRange(range)} className="cursor-pointer">
                  {range}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Action Type */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-background border-border text-foreground hover:bg-muted/50">
                <RefreshCw size={14} className="text-muted-foreground" />
                {actionType}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-card border-border text-card-foreground">
              {actionTypes.map((type) => (
                <DropdownMenuItem key={type} onClick={() => setActionType(type)} className="cursor-pointer">
                  {type}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Performed By */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-background border-border text-foreground hover:bg-muted/50">
                <User size={14} className="text-muted-foreground" />
                {performedBy}
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-card border-border text-card-foreground">
              {users.map((user) => (
                <DropdownMenuItem key={user} onClick={() => setPerformedBy(user)} className="cursor-pointer">
                  {user}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Search */}
          <div className="flex-1 max-w-xs relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search lead, company, or user..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Mobile Filter Button */}
      <div className="md:hidden sticky top-0 z-30 bg-card border-b border-border px-4 py-3">
        <Button
          variant="outline"
          className="w-full justify-between bg-background border-border text-foreground"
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
          <div className="absolute bottom-0 left-0 right-0 bg-card border-t border-border rounded-t-2xl p-4 space-y-4 max-h-[80vh] overflow-y-auto text-card-foreground shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Filters</h3>
              <button onClick={() => setMobileFiltersOpen(false)}>
                <X size={20} className="text-muted-foreground hover:text-foreground" />
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search lead, company, or user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-3 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground"
              />
            </div>

            {/* Date Range */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Date Range</label>
              <div className="flex flex-wrap gap-2">
                {dateRanges.map((range) => (
                  <button
                    key={range}
                    onClick={() => setDateRange(range)}
                    className={cn(
                      "px-3 py-2 text-sm rounded-lg border transition-colors",
                      dateRange === range
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Type */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Action Type</label>
              <div className="flex flex-wrap gap-2">
                {actionTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setActionType(type)}
                    className={cn(
                      "px-3 py-2 text-sm rounded-lg border transition-colors",
                      actionType === type
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Performed By */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Performed By</label>
              <div className="flex flex-wrap gap-2">
                {users.map((user) => (
                  <button
                    key={user}
                    onClick={() => setPerformedBy(user)}
                    className={cn(
                      "px-3 py-2 text-sm rounded-lg border transition-colors",
                      performedBy === user
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Total Logs</p>
              <Activity size={16} className="text-blue-500" />
            </div>
            <p className="text-3xl font-bold text-foreground font-mono">{totalCount}</p>
          </div>
          <div className="bg-card rounded-2xl border border-border p-6 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Active Users</p>
              <User size={16} className="text-emerald-500" />
            </div>
            <p className="text-3xl font-bold text-foreground font-mono">
              {[...new Set(entries.map(e => e.user_id))].length}
            </p>
          </div>
          <div className="bg-card rounded-2xl border border-border p-6 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Storage Status</p>
              <HardDrive size={16} className="text-amber-500" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 w-1/4 rounded-full" />
              </div>
              <span className="text-xs font-bold text-muted-foreground uppercase">24%</span>
            </div>
          </div>
        </div>

        {/* Audit Log - Primary Element */}
        <div className="bg-card rounded-lg border border-border overflow-hidden shadow-xs">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-muted-foreground" />
              <h3 className="font-semibold text-foreground">Activity Log</h3>
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-medium">Read-only</span>
            </div>
            <p className="text-xs text-muted-foreground font-mono">Tamper-proof system log</p>
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/40 border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Timestamp</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Record</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Change</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((entry) => {
                  const config = actionTypeConfig[entry.action] || { label: entry.action, icon: FileText, color: "text-muted-foreground", bg: "bg-muted", border: "border-border" }
                  const entityConfig = entityTypeConfig[entry.entity_table] || { label: entry.entity_table?.replace(/_/g, ' ') || "System", icon: HardDrive, color: "text-muted-foreground" }
                  const Icon = config.icon
                  const EntityIcon = entityConfig.icon
                  const ts = formatTimestamp(entry.created_at)
                  const isExpanded = expandedEntry === entry.id

                  // Try to find a name for the record
                  const vals = entry.new_values || entry.old_values || {}
                  const recordName = vals.name || vals.first_name || vals.title || vals.label || vals.field_name || null

                  return (
                    <Fragment key={entry.id}>
                      <tr className={cn("hover:bg-muted/30 transition-colors group cursor-pointer", isExpanded && "bg-muted/50")} onClick={() => toggleExpand(entry.id)}>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center text-muted-foreground border border-border">
                              <Clock size={16} />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-foreground font-mono leading-none">{ts.time}</p>
                              <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-tight mt-1">{ts.date}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8 ring-2 ring-card shadow-xs ring-offset-1">
                              <AvatarFallback className="bg-muted text-foreground text-xs font-bold">
                                {entry.user_name ? entry.user_name.split(' ').map(n => n[0]).join('').toUpperCase() : '??'}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-foreground truncate">{entry.user_name || "Unknown User"}</p>
                              <p className="text-[10px] text-muted-foreground truncate">{entry.user_email || "No email provided"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider", config.bg, config.color, "border", config.border)}>
                            <Icon size={12} />
                            {config.label}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className={cn("p-1.5 rounded-lg bg-muted border border-border", entityConfig.color)}>
                              <EntityIcon size={14} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-foreground border-b border-dotted border-border uppercase tracking-tight">{entityConfig.label}</p>
                                {recordName && (
                                  <span className="text-xs font-semibold text-muted-foreground truncate max-w-[120px]">
                                    ({recordName})
                                  </span>
                                )}
                              </div>
                              <p className="text-[9px] text-muted-foreground font-mono mt-0.5 truncate">{entry.entity_id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {renderChanges(entry)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-end">
                            <div className={cn("p-1.5 rounded-md transition-colors", isExpanded ? "bg-muted text-foreground" : "text-muted-foreground group-hover:text-foreground group-hover:bg-muted")}>
                              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </div>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} className="px-4 pb-6 pt-2 bg-muted/20 border-y border-border">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 px-4">
                              <div className="space-y-4">
                                <div className="p-4 bg-card rounded-xl border border-border shadow-xs">
                                  <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-3">System Metadata</h4>
                                  <div className="space-y-3">
                                    <div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">Log Entry ID</p>
                                      <code className="text-[10px] text-primary break-all font-mono">{entry.id}</code>
                                    </div>
                                    <div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">IP Address</p>
                                      <p className="text-xs font-mono text-foreground">{entry.ip_address || "Unavailable"}</p>
                                    </div>
                                    <div>
                                      <p className="text-[9px] font-bold text-muted-foreground uppercase">User Agent</p>
                                      <p className="text-[10px] text-muted-foreground truncate" title={entry.user_agent}>{entry.user_agent || "System"}</p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <div className="md:col-span-3 space-y-4">
                                <div className="p-5 bg-card rounded-xl border border-border shadow-xs h-full">
                                  <div className="flex items-center justify-between mb-4">
                                    <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Property Comparison</h4>
                                    <div className="flex items-center gap-3 text-[10px] font-bold">
                                      <div className="flex items-center gap-1.5 px-2 py-1 bg-muted rounded border border-border text-muted-foreground">
                                        <div className="w-2 h-2 rounded-full bg-muted-foreground/50" />
                                        PREV
                                      </div>
                                      <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-500/10 rounded border border-blue-500/30 text-blue-600 dark:text-blue-400">
                                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                                        NEW
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-3">
                                    {getDeltas(entry).length > 0 ? (
                                      <div className="grid grid-cols-1 gap-2">
                                        {getDeltas(entry).map((delta, idx) => (
                                          <div key={idx} className="group flex flex-col md:flex-row md:items-center gap-4 p-3 rounded-lg hover:bg-muted/40 transition-colors border border-transparent hover:border-border">
                                            <div className="md:w-1/4">
                                              <p className="text-xs font-bold text-foreground capitalize">{delta.field}</p>
                                            </div>
                                            <div className="flex-1 flex items-center gap-2 overflow-hidden">
                                              <div className="flex-1 min-w-0 p-2 bg-muted/50 rounded border border-border text-xs text-muted-foreground font-mono truncate" title={String(delta.old)}>
                                                {delta.old === null || delta.old === undefined || delta.old === '' ? <span className="opacity-40 italic">empty</span> : String(delta.old)}
                                              </div>
                                              <ArrowRight size={14} className="text-muted-foreground/60 flex-shrink-0" />
                                              <div className="flex-1 min-w-0 p-2 bg-blue-500/10 rounded border border-blue-500/30 text-xs text-blue-600 dark:text-blue-400 font-bold font-mono truncate shadow-xs" title={String(delta.new)}>
                                                {delta.new === null || delta.new === undefined || delta.new === '' ? <span className="opacity-40 italic">empty</span> : String(delta.new)}
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="flex flex-col items-center justify-center py-10 text-center bg-muted/30 rounded-lg border border-dashed border-border">
                                        <Activity size={24} className="text-muted-foreground/50 mb-2" />
                                        <p className="text-xs text-muted-foreground font-medium">No property changes to compare</p>
                                      </div>
                                    )}
                                  </div>

                                  {/* Raw Data Toggle (Optional) */}
                                  <div className="mt-8 pt-6 border-t border-border">
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="h-7 text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground gap-2">
                                          <Search size={12} />
                                          View Raw JSON Payload
                                          <ChevronDown size={12} />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="start" className="w-[600px] p-0 bg-card border-border">
                                        <div className="grid grid-cols-2 divide-x divide-border bg-slate-950 rounded-lg overflow-hidden h-[400px]">

                                          {/* Left Side: Original */}
                                          <div className="flex flex-col p-4 h-full overflow-hidden">
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 shrink-0">Original</p>
                                            <pre className="text-[10px] text-slate-300 font-mono overflow-auto flex-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                                              {JSON.stringify(entry.old_values, null, 2)}
                                            </pre>
                                          </div>

                                          {/* Right Side: Updated */}
                                          <div className="flex flex-col p-4 h-full overflow-hidden">
                                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 shrink-0">Updated</p>
                                            <pre className="text-[10px] text-emerald-400 font-mono overflow-auto flex-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                                              {JSON.stringify(entry.new_values, null, 2)}
                                            </pre>
                                          </div>

                                        </div>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Loading State Skeleton */}
          {isLoading && (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-12 w-full rounded-xl bg-muted" />
                </div>
              ))}
            </div>
          )}

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-border">
            {entries.map((entry) => {
              const config = actionTypeConfig[entry.action] || { label: entry.action, icon: FileText, color: "text-muted-foreground", bg: "bg-muted", border: "border-border" }
              const entityConfig = entityTypeConfig[entry.entity_table] || { label: entry.entity_table?.replace(/_/g, ' ') || "System", icon: HardDrive, color: "text-muted-foreground" }
              const ts = formatTimestamp(entry.created_at)
              const isExpanded = expandedEntry === entry.id

              // Try to find a name for the record
              const vals = entry.new_values || entry.old_values || {}
              const recordName = vals.name || vals.first_name || vals.title || vals.label || vals.field_name || null

              return (
                <div key={entry.id} className="p-4 bg-card active:bg-muted/50 transition-colors" onClick={() => toggleExpand(entry.id)}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8 ring-1 ring-border">
                        <AvatarFallback className="bg-muted text-foreground text-xs font-bold">
                          {entry.user_name ? entry.user_name.split(' ').map(n => n[0]).join('').toUpperCase() : '??'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{entry.user_name || "Unknown"}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{ts.time} · {ts.date}</p>
                      </div>
                    </div>
                    <div className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-tight", config.bg, config.color, "border", config.border)}>
                      <config.icon size={10} />
                      {config.label}
                    </div>
                  </div>

                  <div className="mb-3 pl-10">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Target:</span>
                      <div className="flex items-center gap-1.5">
                        <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded bg-muted border border-border", entityConfig.color)}>
                          {entityConfig.label}
                        </span>
                        {recordName && (
                          <span className="text-[10px] font-semibold text-muted-foreground truncate max-w-[150px]">
                            ({recordName})
                          </span>
                        )}
                      </div>
                    </div>
                    {renderChanges(entry)}
                  </div>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-border space-y-3 pl-10">
                      <div className="bg-muted/50 p-2 rounded text-[10px] font-mono break-all text-muted-foreground border border-border">
                        ID: {entry.id}
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">New Values</p>
                        <pre className="text-[9px] bg-slate-950 text-slate-300 p-3 rounded-lg overflow-auto max-h-[150px] font-mono shadow-inner border border-border">
                          {JSON.stringify(entry.new_values, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {!isLoading && entries.length === 0 && (
            <div className="p-8 text-center">
              <Shield size={32} className="mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No audit entries found matching your filters</p>
            </div>
          )}

          {/* Load More */}
          {entries.length > 0 && (
            <div className="p-4 border-t border-border text-center">
              <Button variant="outline" size="sm" className="bg-transparent border-border text-foreground">
                Load More Entries
              </Button>
            </div>
          )}
        </div>

        {/* Tamper-proof Notice */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Shield size={12} />
          <span>This audit trail is system-generated and read-only. All entries are tamper-proof.</span>
        </div>
      </div>
    </div>
  )
}
