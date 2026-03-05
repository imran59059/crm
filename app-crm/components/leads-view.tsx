"use client"

import { useState, useEffect } from "react"
import { Plus, Filter, Upload, Download, Search, Mail, Phone, Building2, MoreVertical, Trash2, Edit2, Loader2, UserCheck, Calendar, Briefcase, Globe, User, Hash, DollarSign } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { leadsApi } from "@/lib/api/leads"
import { statusApi, type LeadStatus } from "@/lib/api/statuses"
import type { Lead, CreateLeadInput } from "@/lib/types/leads"
import { LeadDetails } from "./lead-details"
import * as XLSX from "xlsx"
import { useLoadingStore } from "@/lib/store/use-loading-store"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"

const DEFAULT_STATUS_COLOR = "bg-gray-100 text-gray-800 border-gray-200"

// STATUS_CONFIG is now dynamic

const SOURCE_OPTIONS = [
    "Website",
    "Referral",
    "Social Media",
    "Email Campaign",
    "Cold Call",
    "Trade Show",
    "Partner",
    "Other"
]

export function LeadsView() {
    const [leads, setLeads] = useState<Lead[]>([])
    const [filteredLeads, setFilteredLeads] = useState<Lead[]>([])
    const { startLoading, stopLoading, isLoading } = useLoadingStore()
    const [isLoadingLeads, setIsLoadingLeads] = useState(false)
    const showSkeleton = useDelayedLoading(isLoadingLeads)
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState<string>("all")
    const [sourceFilter, setSourceFilter] = useState<string>("all")
    const [qualityFilter, setQualityFilter] = useState<string>("all")
    const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set())
    const [statuses, setStatuses] = useState<LeadStatus[]>([])
    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const [showConvertDialog, setShowConvertDialog] = useState(false)
    const [showFilters, setShowFilters] = useState(false)
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
    const [formData, setFormData] = useState<CreateLeadInput>({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        company_name: "",
        source: "",
        job_title: "",
        industry: "",
        company_size: "",
        annual_revenue: "",
        country: "",
        website: "",
    })
    const [selectedLeadIndex, setSelectedLeadIndex] = useState(0)

    const [importSummary, setImportSummary] = useState<{
        total: number;
        valid: number;
        duplicatesInFile: number;
        invalid: number;
        leads: CreateLeadInput[];
    } | null>(null)
    const [showImportConfirm, setShowImportConfirm] = useState(false)
    const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null)
    const [disqualificationModal, setDisqualificationModal] = useState<{
        isOpen: boolean;
        leadIds: string[];
        status: string;
        remarks: string;
    }>({
        isOpen: false,
        leadIds: [],
        status: "",
        remarks: "",
    })
    const [targetConvertedStatus, setTargetConvertedStatus] = useState<string | null>(null)

    useEffect(() => {
        fetchLeads()
        fetchStatuses()
    }, [])

    const fetchStatuses = async () => {
        try {
            const response = await statusApi.getStatuses()
            setStatuses(response.data)
        } catch (error) {
            console.error("Failed to fetch statuses:", error)
        }
    }

    useEffect(() => {
        filterLeads()
    }, [leads, searchQuery, statusFilter, sourceFilter, qualityFilter])

    const fetchLeads = async () => {
        try {
            // Use local loader for initial fetch or when leads list is empty
            if (leads.length === 0) setIsLoadingLeads(true)

            const response = await leadsApi.getAll()
            const freshLeads = response.data
            setLeads(freshLeads)

            // Update selectedLead reference if one is open to keep data fresh
            if (selectedLead) {
                const updatedLead = freshLeads.find((l: Lead) => l.id === selectedLead.id)
                if (updatedLead) setSelectedLead(updatedLead)
            }
        } catch (error) {
            toast.error("Failed to fetch leads")
            console.error(error)
        } finally {
            setIsLoadingLeads(false)
        }
    }

    const filterLeads = () => {
        let filtered = [...leads]

        if (searchQuery) {
            filtered = filtered.filter(
                (lead) =>
                    lead.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    lead.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    lead.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    lead.company_name?.toLowerCase().includes(searchQuery.toLowerCase())
            )
        }

        if (statusFilter !== "all") {
            filtered = filtered.filter((lead) => lead.status === statusFilter)
        }

        if (sourceFilter !== "all") {
            filtered = filtered.filter((lead) => lead.source === sourceFilter)
        }

        if (qualityFilter !== "all") {
            filtered = filtered.filter((lead) => lead.lead_quality === qualityFilter)
        }

        setFilteredLeads(filtered)
    }

    const handleCreateLead = async () => {
        try {
            if (!formData.first_name || !formData.last_name || !formData.email) {
                toast.error("Please fill in all required fields")
                return
            }

            startLoading("Creating lead...")
            await leadsApi.create(formData)
            toast.success("Lead created successfully")
            setShowCreateDialog(false)
            setFormData({
                first_name: "",
                last_name: "",
                email: "",
                phone: "",
                company_name: "",
                source: "",
                job_title: "",
                industry: "",
                company_size: "",
                annual_revenue: "",
                country: "",
                website: "",
            })
            fetchLeads()
        } catch (error) {
            toast.error("Failed to create lead")
            console.error(error)
        } finally {
            stopLoading()
        }
    }

    const handleUpdateStatus = async (leadId: string, newStatusValue: string, remarks?: string) => {
        const targetStatus = statuses.find(s => s.value === newStatusValue)
        const isTerminalLost = targetStatus?.category === 'DISQUALIFIED' || targetStatus?.category === 'UNQUALIFIED'
        const isConverted = targetStatus?.category === 'CONVERTED'

        // If status category is CONVERTED, trigger the full conversion flow
        if (isConverted) {
            const lead = leads.find(l => l.id === leadId)
            if (lead) {
                setSelectedLead(lead)
                setTargetConvertedStatus(newStatusValue)
                setShowConvertDialog(true)
                return
            }
        }

        if (!remarks && isTerminalLost) {
            setDisqualificationModal({
                isOpen: true,
                leadIds: [leadId],
                status: targetStatus?.label || newStatusValue,
                remarks: "",
            })
            return
        }

        try {
            setUpdatingLeadId(leadId)
            startLoading("Updating status...")
            await leadsApi.updateStatus(leadId, newStatusValue, remarks)
            toast.success("Lead status updated")

            // Optimistic local update
            setLeads(prev => prev.map(lead =>
                lead.id === leadId ? { ...lead, status: newStatusValue as any } : lead
            ))
            setDisqualificationModal(prev => ({ ...prev, isOpen: false }))
        } catch (error) {
            toast.error("Failed to update lead status")
            console.error(error)
        } finally {
            setUpdatingLeadId(null)
            stopLoading()
        }
    }

    const handleConvertLead = async () => {
        if (!selectedLead) return

        try {
            startLoading("Converting lead...")
            await leadsApi.convert(selectedLead.id, {
                conversion_note: "Lead converted to contact",
                status: targetConvertedStatus || undefined
            })
            toast.success("Lead converted successfully")
            setShowConvertDialog(false)
            setSelectedLead(null)
            setTargetConvertedStatus(null)
            fetchLeads()
        } catch (error) {
            toast.error("Failed to convert lead")
            console.error(error)
        } finally {
            stopLoading()
        }
    }

    const handleSelectLead = (leadId: string) => {
        const newSelected = new Set(selectedLeads)
        if (newSelected.has(leadId)) {
            newSelected.delete(leadId)
        } else {
            newSelected.add(leadId)
        }
        setSelectedLeads(newSelected)
    }

    const handleSelectLeadRow = (lead: Lead) => {
        setSelectedLead(lead)
        const index = filteredLeads.findIndex((l) => l.id === lead.id)
        setSelectedLeadIndex(index)
    }

    const handleNavigateLead = (index: number) => {
        if (index >= 0 && index < filteredLeads.length) {
            const lead = filteredLeads[index]
            setSelectedLead(lead)
            setSelectedLeadIndex(index)
        }
    }

    const handleSelectAll = () => {
        if (selectedLeads.size === filteredLeads.length) {
            setSelectedLeads(new Set())
        } else {
            setSelectedLeads(new Set(filteredLeads.map(lead => lead.id)))
        }
    }

    const handleExport = (leadsToExport: Lead[] = filteredLeads) => {
        if (leadsToExport.length === 0) {
            toast.error("No leads to export")
            return
        }

        if (leadsToExport.length > 1000) {
            toast.error(`Maximum 1000 leads can be exported at once. Currently selected: ${leadsToExport.length}`)
            return
        }

        try {
            const exportData = leadsToExport.map(lead => ({
                'First Name': lead.first_name,
                'Last Name': lead.last_name,
                'Email': lead.email,
                'Phone': lead.phone || '',
                'Company': lead.company_name || '',
                'Status': lead.status,
                'Source': lead.source || '',
                'Country': lead.country || '',
                'Created At': new Date(lead.created_at).toLocaleDateString()
            }))

            const worksheet = XLSX.utils.json_to_sheet(exportData)
            const workbook = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(workbook, worksheet, "Leads")
            XLSX.writeFile(workbook, `leads_export_${new Date().toISOString().split('T')[0]}.xlsx`)
            toast.success("Leads exported successfully")
        } catch (error) {
            console.error("Export error:", error)
            toast.error("Failed to export leads")
        }
    }

    const handleBulkDelete = async () => {
        if (selectedLeads.size === 0) return
        if (!confirm(`Are you sure you want to delete ${selectedLeads.size} leads?`)) return

        try {
            startLoading(`Deleting ${selectedLeads.size} leads...`)
            await leadsApi.bulkDelete(Array.from(selectedLeads))
            toast.success(`Successfully deleted ${selectedLeads.size} leads`)
            setSelectedLeads(new Set())
            fetchLeads()
        } catch (error) {
            console.error("Bulk delete error:", error)
            toast.error("Failed to delete leads")
        } finally {
            stopLoading()
        }
    }

    const handleDeleteLead = async (leadId: string) => {
        if (!confirm("Are you sure you want to delete this lead?")) return

        try {
            startLoading("Deleting lead...")
            await leadsApi.bulkDelete([leadId])
            toast.success("Lead deleted successfully")
            fetchLeads()
        } catch (error) {
            console.error("Delete lead error:", error)
            toast.error("Failed to delete lead")
        } finally {
            stopLoading()
        }
    }

    const handleBulkStatusUpdate = async (newStatusValue: string, remarks?: string) => {
        if (selectedLeads.size === 0) return

        const targetStatus = statuses.find(s => s.value === newStatusValue)
        const isTerminalLost = targetStatus?.category === 'DISQUALIFIED' || targetStatus?.category === 'UNQUALIFIED'

        if (!remarks && isTerminalLost) {
            setDisqualificationModal({
                isOpen: true,
                leadIds: Array.from(selectedLeads),
                status: targetStatus?.label || newStatusValue,
                remarks: "",
            })
            return
        }

        try {
            startLoading(`Updating ${selectedLeads.size} leads...`)
            await leadsApi.bulkUpdateStatus(Array.from(selectedLeads), newStatusValue, remarks)
            toast.success(`Successfully updated ${selectedLeads.size} leads`)
            setSelectedLeads(new Set())
            fetchLeads()
            setDisqualificationModal(prev => ({ ...prev, isOpen: false }))
        } catch (error) {
            console.error("Bulk status update error:", error)
            toast.error("Failed to update status")
        } finally {
            stopLoading()
        }
    }

    const handleConfirmDisqualification = () => {
        if (!disqualificationModal.remarks.trim()) {
            toast.error("Please provide a reason/remarks")
            return
        }

        if (disqualificationModal.leadIds.length === 1) {
            handleUpdateStatus(disqualificationModal.leadIds[0], disqualificationModal.status, disqualificationModal.remarks)
        } else {
            handleBulkStatusUpdate(disqualificationModal.status, disqualificationModal.remarks)
        }
    }

    const [showImportDialog, setShowImportDialog] = useState(false)
    const [isImporting, setIsImporting] = useState(false)

    const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const reader = new FileReader()
        reader.onload = async (event) => {
            try {
                const data = event.target?.result
                const workbook = XLSX.read(data, { type: 'array' })
                const sheetName = workbook.SheetNames[0]
                const sheet = workbook.Sheets[sheetName]
                const jsonData: any[] = XLSX.utils.sheet_to_json(sheet)

                if (jsonData.length > 1000) {
                    toast.error(`Maximum 1000 leads can be imported at once. Your file has ${jsonData.length} leads.`)
                    e.target.value = ''
                    return
                }

                let total = jsonData.length
                let invalid = 0
                let duplicatesInFile = 0
                const seenEmails = new Set<string>()
                const validLeads: CreateLeadInput[] = []

                jsonData.forEach((row: any) => {
                    const lead: any = {}
                    Object.keys(row).forEach(key => {
                        const normalizedKey = key.trim().toLowerCase().replace(/\s+/g, '_')
                        const value = row[key]

                        if (normalizedKey === 'first_name' || normalizedKey === 'firstname' || normalizedKey === 'first') lead.first_name = value
                        else if (normalizedKey === 'last_name' || normalizedKey === 'lastname' || normalizedKey === 'last') lead.last_name = value
                        else if (normalizedKey === 'email') lead.email = value?.toString().trim().toLowerCase()
                        else if (normalizedKey === 'phone' || normalizedKey === 'mobile') lead.phone = value?.toString()
                        else if (normalizedKey === 'company' || normalizedKey === 'company_name') lead.company_name = value
                        else if (normalizedKey === 'source') lead.source = value
                        else if (normalizedKey === 'job_title' || normalizedKey === 'title') lead.job_title = value
                        else if (normalizedKey === 'industry') lead.industry = value
                        else if (normalizedKey === 'company_size' || normalizedKey === 'size') lead.company_size = value
                        else if (normalizedKey === 'annual_revenue' || normalizedKey === 'revenue') lead.annual_revenue = value
                        else if (normalizedKey === 'country') lead.country = value
                        else if (normalizedKey === 'website') lead.website = value
                    })

                    if (lead.first_name && lead.last_name && lead.email) {
                        if (seenEmails.has(lead.email)) {
                            duplicatesInFile++
                        } else {
                            seenEmails.add(lead.email)
                            validLeads.push(lead)
                        }
                    } else {
                        invalid++
                    }
                })

                setImportSummary({
                    total,
                    valid: validLeads.length,
                    duplicatesInFile,
                    invalid,
                    leads: validLeads
                })
                setShowImportConfirm(true)

            } catch (error) {
                console.error("Import error:", error)
                toast.error("Failed to parse file. Make sure it's a valid CSV or Excel file.")
            } finally {
                e.target.value = ''
            }
        }
        reader.readAsArrayBuffer(file)
    }

    const confirmImport = async () => {
        if (!importSummary || importSummary.leads.length === 0) return

        try {
            setIsImporting(true)
            const response = await leadsApi.import(importSummary.leads)
            if (response.success) {
                toast.success(response.message)
                setShowImportConfirm(false)
                setImportSummary(null)
                fetchLeads()
            }
        } catch (error) {
            console.error("Confirm import error:", error)
            toast.error("Failed to import leads")
        } finally {
            setIsImporting(false)
        }
    }

    const downloadSampleCSV = () => {
        const headers = "first_name,last_name,email,phone,company_name,source,job_title,industry,company_size,annual_revenue,country,website"
        const sample = "\nJohn,Doe,john@example.com,1234567890,Acme Inc,Website,Sales Manager,Technology,11-50,$1M - $5M,United States,https://acme.com"
        const blob = new Blob([headers + sample], { type: 'text/csv' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'leads_sample.csv'
        a.click()
        window.URL.revokeObjectURL(url)
    }

    const getLeadInitials = (lead: Lead) => {
        return `${lead.first_name[0]}${lead.last_name[0]}`.toUpperCase()
    }

    const getLeadFullName = (lead: Lead) => {
        return `${lead.first_name} ${lead.last_name}`
    }

    const formatDate = (dateString: string) => {
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
    }

    // if (isLoading) {
    //     return (
    //         <div className="flex items-center justify-center h-full">
    //             <Loader2 className="h-8 w-8 animate-spin text-primary" />
    //         </div>
    //     )
    // }

    return (
        <div className="h-full flex flex-col bg-background">
            {/* Header */}
            <div className="border-b border-border bg-background p-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    {/* Left side - Action buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button onClick={() => setShowCreateDialog(true)} className="gap-2">
                            <Plus className="h-4 w-4" />
                            <span className="hidden sm:inline">Add New Lead</span>
                            <span className="sm:hidden">New</span>
                        </Button>
                        <Button
                            variant={showFilters ? "default" : "outline"}
                            onClick={() => setShowFilters(!showFilters)}
                            className="gap-2"
                        >
                            <Filter className="h-4 w-4" />
                            <span className="hidden sm:inline">Filters</span>
                        </Button>
                        <div className="relative">
                            <input
                                type="file"
                                id="csv-import"
                                className="hidden"
                                accept=".csv, .xlsx, .xls"
                                onChange={handleImport}
                                disabled={isImporting}
                            />
                            <Button
                                variant="outline"
                                onClick={() => document.getElementById('csv-import')?.click()}
                                className="gap-2"
                                disabled={isImporting}
                            >
                                <Upload className="h-4 w-4" />
                                <span className="hidden md:inline">{isImporting ? "Importing..." : "Import"}</span>
                            </Button>
                        </div>
                        <Button variant="outline" onClick={downloadSampleCSV} className="gap-2 text-xs hidden md:flex">
                            Sample CSV
                        </Button>
                    </div>

                    {/* Priority Tabs */}
                    <div className="hidden lg:flex bg-muted/50 p-1 rounded-lg gap-1 border border-border">
                        <button
                            onClick={() => setQualityFilter("all")}
                            className={cn(
                                "px-3 py-1 text-xs font-semibold rounded-md transition-all",
                                qualityFilter === "all" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setQualityFilter("hot")}
                            className={cn(
                                "px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5",
                                qualityFilter === "hot" ? "bg-background shadow-sm text-red-600 font-bold" : "text-muted-foreground hover:text-red-500"
                            )}
                        >
                            <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                            Hot
                        </button>
                        <button
                            onClick={() => setQualityFilter("warm")}
                            className={cn(
                                "px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5",
                                qualityFilter === "warm" ? "bg-background shadow-sm text-yellow-600 font-bold" : "text-muted-foreground hover:text-yellow-500"
                            )}
                        >
                            <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                            Warm
                        </button>
                        <button
                            onClick={() => setQualityFilter("cold")}
                            className={cn(
                                "px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5",
                                qualityFilter === "cold" ? "bg-background shadow-sm text-cyan-600 font-bold" : "text-muted-foreground hover:text-cyan-500"
                            )}
                        >
                            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                            Cold
                        </button>
                    </div>

                    {/* Right side - Export */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {selectedLeads.size > 0 ? (
                            <div className="flex items-center gap-2 bg-primary/5 p-1 rounded-lg border border-primary/20 animate-in fade-in slide-in-from-right-4">
                                <span className="px-2 text-xs font-medium text-primary border-r border-primary/20">
                                    {selectedLeads.size} Selected
                                </span>
                                <div className="flex items-center gap-1">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm" className="h-8 gap-2 text-xs" disabled={isLoading}>
                                                <UserCheck className="h-3.5 w-3.5" />
                                                Update Status
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            {statuses.filter(s => s.is_active).map((status) => (
                                                <DropdownMenuItem
                                                    key={status.id}
                                                    onClick={() => handleBulkStatusUpdate(status.value)}
                                                >
                                                    <div className="flex items-center gap-2 w-full justify-between">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: status.color }} />
                                                            {status.label}
                                                        </div>
                                                        {status.category === 'CONVERTED' && (
                                                            <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                                        )}
                                                    </div>
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>

                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 gap-2 text-xs"
                                        onClick={() => handleExport(filteredLeads.filter(l => selectedLeads.has(l.id)))}
                                        disabled={isLoading}
                                    >
                                        <Download className="h-3.5 w-3.5" />
                                        Export
                                    </Button>

                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 gap-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                                        onClick={handleBulkDelete}
                                        disabled={isLoading}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <Button variant="outline" onClick={() => handleExport()} className="gap-2 hidden md:flex">
                                <Download className="h-4 w-4" />
                                Export
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filters Row */}
                {showFilters && (
                    <div className="mt-4 flex items-center gap-3">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search leads..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-[150px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                {statuses.filter(s => s.is_active).map(status => (
                                    <SelectItem key={status.id} value={status.value}>
                                        {status.label}
                                    </SelectItem>
                                ))}
                                <SelectItem value="converted">Converted</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={sourceFilter} onValueChange={setSourceFilter}>
                            <SelectTrigger className="w-[150px]">
                                <SelectValue placeholder="Source" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Sources</SelectItem>
                                {SOURCE_OPTIONS.map((source) => (
                                    <SelectItem key={source} value={source}>
                                        {source}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </div>

            {/* Table - Desktop Only */}
            <div className="flex-1 overflow-auto hidden md:block">
                {showSkeleton ? (
                    <SkeletonLoader type="table" count={10} className="p-6" />
                ) : isLoadingLeads ? null : (
                    <table className="w-full">
                        <thead className="bg-muted/50 border-b border-border sticky top-0 z-10">
                            <tr>
                                <th className="px-4 py-3 text-left w-12">
                                    <Checkbox
                                        checked={selectedLeads.size === filteredLeads.length && filteredLeads.length > 0}
                                        onCheckedChange={handleSelectAll}
                                    />
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Name
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Email
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Mobile No.
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Status
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Company
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Score
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Source
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">
                                    Executive
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {filteredLeads.map((lead) => {
                                const statusObj = statuses.find(s => s.value === lead.status)
                                const isConverted = statusObj?.category === 'CONVERTED' || lead.status === 'converted'
                                const statusLabel = statusObj?.label || lead.status

                                const statusStyle = isConverted
                                    ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                    : statusObj ? { backgroundColor: `${statusObj.color}15`, color: statusObj.color, borderColor: `${statusObj.color}30` }
                                        : undefined

                                return (
                                    <tr
                                        key={lead.id}
                                        onClick={() => handleSelectLeadRow(lead)}
                                        className="hover:bg-muted/30 transition-colors cursor-pointer"
                                    >
                                        <td className="px-4 py-3">
                                            <div onClick={(e) => e.stopPropagation()}>
                                                <Checkbox
                                                    checked={selectedLeads.has(lead.id)}
                                                    onCheckedChange={() => handleSelectLead(lead.id)}
                                                />
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-xs">
                                                        {getLeadInitials(lead)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <span className="font-medium text-sm">{getLeadFullName(lead)}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <Mail className="h-3.5 w-3.5" />
                                                <span>{lead.email}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <Phone className="h-3.5 w-3.5" />
                                                <span>{lead.phone || "—"}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            {isConverted ? (
                                                <Badge
                                                    variant="outline"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className={cn(
                                                        "cursor-not-allowed opacity-75",
                                                        typeof statusStyle === 'string' ? statusStyle : ""
                                                    )}
                                                    style={typeof statusStyle === 'object' ? statusStyle : {}}
                                                >
                                                    {statusLabel}
                                                </Badge>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                        <Badge
                                                            variant="outline"
                                                            className={cn(
                                                                "cursor-pointer hover:opacity-80 transition-opacity",
                                                                typeof statusStyle === 'string' ? statusStyle : "",
                                                                updatingLeadId === lead.id && "opacity-50 pointer-events-none"
                                                            )}
                                                            style={typeof statusStyle === 'object' ? statusStyle : {}}
                                                        >
                                                            {updatingLeadId === lead.id ? (
                                                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                                            ) : null}
                                                            {statusLabel}
                                                        </Badge>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
                                                        {statuses.filter(s => s.is_active).map((status) => (
                                                            <DropdownMenuItem
                                                                key={status.id}
                                                                onClick={() => handleUpdateStatus(lead.id, status.value)}
                                                                disabled={lead.status === status.value}
                                                            >
                                                                <div className="flex items-center gap-2 w-full justify-between">
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: status.color }} />
                                                                        {status.label}
                                                                    </div>
                                                                    {status.category === 'CONVERTED' && (
                                                                        <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                                                    )}
                                                                </div>
                                                            </DropdownMenuItem>
                                                        ))}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-sm text-foreground">{lead.company_name || "—"}</span>
                                        </td>
                                        <td className="px-4 py-3 w-full">
                                            <div className="flex items-center gap-2">
                                                <div className={cn(
                                                    "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                                                    (lead.current_score || 0) >= 80 ? "bg-red-100 text-red-700" :
                                                        (lead.current_score || 0) >= 40 ? "bg-yellow-100 text-yellow-700" :
                                                            "bg-cyan-100 text-cyan-700"
                                                )}>
                                                    {lead.current_score || 0} %
                                                </div>
                                                {/* <span className="text-xs text-muted-foreground capitalize">
                                                {lead.lead_quality || 'cold'}
                                            </span> */}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-sm text-muted-foreground max-w-[200px] truncate">
                                                {lead.source ? `${lead.source}` : "—"}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-6 w-6">
                                                    <AvatarFallback className="bg-muted text-xs">
                                                        {lead.owner_name ? lead.owner_name.split(' ').map(n => n[0]).join('').toUpperCase() : "—"}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <span className="text-sm text-muted-foreground truncate max-w-[100px]">
                                                    {lead.owner_name || "Unassigned"}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                                                    <Phone className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                                                    <Calendar className="h-4 w-4" />
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                                        <DropdownMenuItem>
                                                            <Edit2 className="h-4 w-4 mr-2" />
                                                            Edit Lead
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            className="text-destructive"
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                handleDeleteLead(lead.id)
                                                            }}
                                                        >
                                                            <Trash2 className="h-4 w-4 mr-2" />
                                                            Delete Lead
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                )}

                {(!isLoadingLeads && !showSkeleton && filteredLeads.length === 0) && (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                        <p>No leads found. Try adjusting your filters or create a new lead.</p>
                    </div>
                )}
            </div>

            {/* Card View - Mobile Only */}
            <div className="flex-1 overflow-auto md:hidden p-4">
                {showSkeleton ? (
                    <SkeletonLoader type="contact-row" count={5} />
                ) : isLoadingLeads ? null : (
                    <div className="space-y-3">
                        {filteredLeads.map((lead) => {
                            const statusObj = statuses.find(s => s.value === lead.status)
                            const isConverted = statusObj?.category === 'CONVERTED' || lead.status === 'converted'
                            const statusLabel = statusObj?.label || lead.status
                            const statusStyle = isConverted
                                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                : statusObj ? { backgroundColor: `${statusObj.color}15`, color: statusObj.color, borderColor: `${statusObj.color}30` }
                                    : DEFAULT_STATUS_COLOR

                            return (
                                <div
                                    key={lead.id}
                                    onClick={() => handleSelectLeadRow(lead)}
                                    className="bg-card border border-border rounded-lg p-4 space-y-3 cursor-pointer hover:bg-muted/30 transition-colors"
                                >
                                    {/* Header */}
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-3 flex-1">
                                            <Avatar className="h-10 w-10">
                                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-sm">
                                                    {getLeadInitials(lead)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-semibold text-sm">{getLeadFullName(lead)}</h3>
                                                {lead.company_name && (
                                                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <Building2 className="h-3 w-3" />
                                                        {lead.company_name}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                                    <MoreVertical className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        setSelectedLead(lead)
                                                        setShowCreateDialog(true)
                                                    }}
                                                >
                                                    <Edit2 className="h-4 w-4 mr-2" />
                                                    Edit Lead
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    className="text-destructive"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleDeleteLead(lead.id)
                                                    }}
                                                >
                                                    <Trash2 className="h-4 w-4 mr-2" />
                                                    Delete Lead
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>

                                    {/* Contact Info */}
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 text-sm">
                                            <Mail className="h-4 w-4 text-muted-foreground" />
                                            <a href={`mailto:${lead.email}`} className="text-primary hover:underline">
                                                {lead.email}
                                            </a>
                                        </div>
                                        {lead.phone && (
                                            <div className="flex items-center gap-2 text-sm">
                                                <Phone className="h-4 w-4 text-muted-foreground" />
                                                <a href={`tel:${lead.phone}`} className="text-primary hover:underline">
                                                    {lead.phone}
                                                </a>
                                            </div>
                                        )}
                                    </div>

                                    {/* Status and Source */}
                                    <div className="flex items-center gap-2 flex-wrap">
                                        {isConverted ? (
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    "cursor-not-allowed opacity-75",
                                                    typeof statusStyle === 'string' ? statusStyle : ""
                                                )}
                                                style={typeof statusStyle === 'object' ? statusStyle : {}}
                                            >
                                                {statusLabel}
                                            </Badge>
                                        ) : (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                    <Badge
                                                        variant="outline"
                                                        className={cn(
                                                            "cursor-pointer hover:opacity-80 transition-opacity",
                                                            typeof statusStyle === 'string' ? statusStyle : "",
                                                            updatingLeadId === lead.id && "opacity-50 pointer-events-none"
                                                        )}
                                                        style={typeof statusStyle === 'object' ? statusStyle : {}}
                                                    >
                                                        {updatingLeadId === lead.id ? (
                                                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                                        ) : null}
                                                        {statusLabel}
                                                    </Badge>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
                                                    {statuses.filter(s => s.is_active).map((status) => (
                                                        <DropdownMenuItem
                                                            key={status.id}
                                                            onClick={() => handleUpdateStatus(lead.id, status.value)}
                                                            disabled={lead.status === status.value}
                                                        >
                                                            <div className="flex items-center gap-2 w-full justify-between">
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: status.color }} />
                                                                    {status.label}
                                                                </div>
                                                                {status.category === 'CONVERTED' && (
                                                                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                                                )}
                                                            </div>
                                                        </DropdownMenuItem>
                                                    ))}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        )}
                                        {lead.source && (
                                            <span className="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">
                                                {lead.source}
                                            </span>
                                        )}
                                    </div>

                                    {/* Quick Actions */}
                                    <div className="flex items-center gap-2 pt-2 border-t border-border" onClick={(e) => e.stopPropagation()}>
                                        <Button variant="outline" size="sm" className="flex-1 gap-2">
                                            <Phone className="h-4 w-4" />
                                            Call
                                        </Button>
                                        <Button variant="outline" size="sm" className="flex-1 gap-2">
                                            <Mail className="h-4 w-4" />
                                            Email
                                        </Button>
                                        <Button variant="outline" size="sm" className="flex-1 gap-2">
                                            <Calendar className="h-4 w-4" />
                                            Meeting
                                        </Button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}

                {(!isLoadingLeads && !showSkeleton && filteredLeads.length === 0) && (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                        <p className="text-center">No leads found. Try adjusting your filters or create a new lead.</p>
                    </div>
                )}
            </div>

            {/* Create Lead Sheet */}
            <Sheet open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <SheetContent side="right" className="w-full sm:w-[50%] sm:max-w-none flex flex-col h-full p-0 border-l-0 shadow-2xl">
                    <SheetHeader className="p-8 border-b bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/20 dark:to-transparent">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm border border-blue-200/50 dark:border-blue-800/50">
                                <Plus className="h-6 w-6" />
                            </div>
                            <div>
                                <SheetTitle className="text-2xl font-bold tracking-tight">Create New Lead</SheetTitle>
                                <SheetDescription className="text-muted-foreground mt-1">
                                    Fill in the details to add a new lead to your sales pipeline.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                        {/* Section 1: Basic Info */}
                        <section className="space-y-6">
                            <div className="flex items-center gap-2 pb-2 border-b border-muted/50">
                                <User className="h-4 w-4 text-blue-500" />
                                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Basic Information</h3>
                            </div>

                            <div className="grid gap-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="first_name" className="text-sm font-medium">
                                            First Name <span className="text-destructive">*</span>
                                        </Label>
                                        <div className="relative">
                                            <Input
                                                id="first_name"
                                                className="focus-visible:ring-blue-500 transition-all"
                                                value={formData.first_name}
                                                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                                                placeholder="Enter first name"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="last_name" className="text-sm font-medium">
                                            Last Name <span className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="last_name"
                                            className="focus-visible:ring-blue-500 transition-all"
                                            value={formData.last_name}
                                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                                            placeholder="Enter last name"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="text-sm font-medium">
                                            Email Address <span className="text-destructive">*</span>
                                        </Label>
                                        <div className="relative group">
                                            <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-blue-500 transition-colors" />
                                            <Input
                                                id="email"
                                                type="email"
                                                className="pl-10 focus-visible:ring-blue-500 transition-all"
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                placeholder="john@example.com"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="phone" className="text-sm font-medium">Phone Number</Label>
                                        <div className="relative group">
                                            <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-blue-500 transition-colors" />
                                            <Input
                                                id="phone"
                                                type="tel"
                                                className="pl-10 focus-visible:ring-blue-500 transition-all"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                placeholder="+1 (555) 000-0000"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Section 2: Professional Details */}
                        <section className="space-y-6">
                            <div className="flex items-center gap-2 pb-2 border-b border-muted/50">
                                <Briefcase className="h-4 w-4 text-purple-500" />
                                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Professional Details</h3>
                            </div>

                            <div className="grid gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="job_title" className="text-sm font-medium">Job Title</Label>
                                    <Input
                                        id="job_title"
                                        className="focus-visible:ring-purple-500 transition-all"
                                        value={formData.job_title}
                                        onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                                        placeholder="e.g. Sales Manager"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="source" className="text-sm font-medium">Lead Source</Label>
                                        <Select
                                            value={formData.source}
                                            onValueChange={(value) => setFormData({ ...formData, source: value })}
                                        >
                                            <SelectTrigger className="w-full focus:ring-purple-500 bg-background transition-all">
                                                <SelectValue placeholder="Select source" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {SOURCE_OPTIONS.map((source) => (
                                                    <SelectItem key={source} value={source}>
                                                        {source}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="industry" className="text-sm font-medium">Industry</Label>
                                        <Input
                                            id="industry"
                                            className="focus-visible:ring-purple-500 transition-all"
                                            value={formData.industry}
                                            onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                            placeholder="e.g. Technology"
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Section 3: Company Insights */}
                        <section className="space-y-6">
                            <div className="flex items-center gap-2 pb-2 border-b border-muted/50">
                                <Building2 className="h-4 w-4 text-emerald-500" />
                                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Company Insights</h3>
                            </div>

                            <div className="grid gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="company_name" className="text-sm font-medium">Company Name</Label>
                                    <div className="relative group">
                                        <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                                        <Input
                                            id="company_name"
                                            className="pl-10 focus-visible:ring-emerald-500 transition-all"
                                            value={formData.company_name}
                                            onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                                            placeholder="Enter company name"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="country" className="text-sm font-medium">Country / Region</Label>
                                        <div className="relative group">
                                            <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                                            <Input
                                                id="country"
                                                className="pl-10 focus-visible:ring-emerald-500 transition-all"
                                                value={formData.country}
                                                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                                                placeholder="e.g. United States"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="website" className="text-sm font-medium">Company Website</Label>
                                        <Input
                                            id="website"
                                            className="focus-visible:ring-emerald-500 transition-all font-mono text-xs"
                                            value={formData.website}
                                            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                            placeholder="https://example.com"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="company_size" className="text-sm font-medium">Company Size</Label>
                                        <Select
                                            value={formData.company_size}
                                            onValueChange={(value) => setFormData({ ...formData, company_size: value })}
                                        >
                                            <SelectTrigger className="focus:ring-emerald-500 transition-all">
                                                <div className="flex items-center gap-2">
                                                    <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                                                    <SelectValue placeholder="Select size" />
                                                </div>
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="1-10">1-10 Employees</SelectItem>
                                                <SelectItem value="11-50">11-50 Employees</SelectItem>
                                                <SelectItem value="51-200">51-200 Employees</SelectItem>
                                                <SelectItem value="201-500">201-500 Employees</SelectItem>
                                                <SelectItem value="500+">500+ Employees</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="annual_revenue" className="text-sm font-medium">Annual Revenue</Label>
                                        <div className="relative group">
                                            <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                                            <Input
                                                id="annual_revenue"
                                                className="pl-10 focus-visible:ring-emerald-500 transition-all"
                                                value={formData.annual_revenue}
                                                onChange={(e) => setFormData({ ...formData, annual_revenue: e.target.value })}
                                                placeholder="e.g. $1M - $5M"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>

                    <SheetFooter className="p-6 border-t bg-muted/20 flex items-center justify-end gap-3 shrink-0">
                        <Button
                            variant="ghost"
                            onClick={() => setShowCreateDialog(false)}
                            className="hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20 dark:hover:text-red-400 transition-colors"
                        >
                            Discard Changes
                        </Button>
                        <Button
                            onClick={handleCreateLead}
                            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200 dark:shadow-none transition-all px-8"
                        >
                            Save & Create Lead
                        </Button>
                    </SheetFooter>
                </SheetContent>
            </Sheet>

            {/* Convert Lead Dialog */}
            {/* Disqualification Reason Dialog */}
            <Dialog
                open={disqualificationModal.isOpen}
                onOpenChange={(open) => setDisqualificationModal(prev => ({ ...prev, isOpen: open }))}
            >
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <span className="capitalize">{disqualificationModal.status}</span> Reason
                        </DialogTitle>
                        <DialogDescription>
                            Please provide the reason for marking {disqualificationModal.leadIds.length > 1 ? `${disqualificationModal.leadIds.length} leads` : "this lead"} as {disqualificationModal.status}.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="remarks">Remarks / Reason</Label>
                            <Textarea
                                id="remarks"
                                placeholder="Enter details why this lead is being disqualified..."
                                value={disqualificationModal.remarks}
                                onChange={(e) => setDisqualificationModal(prev => ({ ...prev, remarks: e.target.value }))}
                                className="min-h-[100px]"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDisqualificationModal(prev => ({ ...prev, isOpen: false }))}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmDisqualification}
                            disabled={isLoading || !disqualificationModal.remarks.trim()}
                        >
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm {disqualificationModal.status === 'lost' ? 'Lost' : 'Disqualify'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={showConvertDialog} onOpenChange={setShowConvertDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Convert Lead to Contact</DialogTitle>
                        <DialogDescription>
                            This will convert <strong>{selectedLead && getLeadFullName(selectedLead)}</strong> into a contact.
                            {selectedLead?.company_name && ` A company record for "${selectedLead.company_name}" will be created if it doesn't exist.`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-sm text-muted-foreground">
                            Are you sure you want to proceed? This action cannot be undone.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowConvertDialog(false)
                                setSelectedLead(null)
                            }}
                        >
                            Cancel
                        </Button>
                        <Button onClick={handleConvertLead}>Convert Lead</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* Import Confirmation Dialog */}
            <Dialog open={showImportConfirm} onOpenChange={setShowImportConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Confirm Import</DialogTitle>
                        <DialogDescription>
                            Please review the summary of the data found in your file.
                        </DialogDescription>
                    </DialogHeader>
                    {importSummary && (
                        <div className="py-4 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-muted rounded-lg text-center">
                                    <div className="text-2xl font-bold">{importSummary.total}</div>
                                    <div className="text-xs text-muted-foreground uppercase">Total Rows</div>
                                </div>
                                <div className="p-3 bg-green-50 rounded-lg text-center border border-green-100">
                                    <div className="text-2xl font-bold text-green-700">{importSummary.valid}</div>
                                    <div className="text-xs text-green-600 uppercase">Valid Leads</div>
                                </div>
                                <div className="p-3 bg-orange-50 rounded-lg text-center border border-orange-100">
                                    <div className="text-2xl font-bold text-orange-700">{importSummary.duplicatesInFile}</div>
                                    <div className="text-xs text-orange-600 uppercase">Duplicates in file</div>
                                </div>
                                <div className="p-3 bg-red-50 rounded-lg text-center border border-red-100">
                                    <div className="text-2xl font-bold text-red-700">{importSummary.invalid}</div>
                                    <div className="text-xs text-red-600 uppercase">Invalid Rows</div>
                                </div>
                            </div>

                            <div className="text-sm text-muted-foreground bg-blue-50 p-3 rounded-lg border border-blue-100">
                                <p className="font-medium text-blue-800 mb-1">Important Notes:</p>
                                <ul className="list-disc list-inside space-y-1 text-blue-700">
                                    <li>Invalid rows missing Name or Email will be ignored.</li>
                                    <li>Duplicates within the file will be automatically merged.</li>
                                    <li>If any email already exists in the system, it will be skipped.</li>
                                </ul>
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowImportConfirm(false)
                                setImportSummary(null)
                            }}
                            disabled={isImporting}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={confirmImport}
                            disabled={isImporting || !importSummary || importSummary.valid === 0}
                        >
                            {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Confirm & Import
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Lead Details Drawer */}
            {selectedLead && !showConvertDialog && !showCreateDialog && (
                <LeadDetails
                    lead={selectedLead}
                    onClose={() => setSelectedLead(null)}
                    allLeads={filteredLeads}
                    currentIndex={selectedLeadIndex}
                    onNavigate={handleNavigateLead}
                    onUpdate={fetchLeads}
                    onConvert={() => setShowConvertDialog(true)}
                    statuses={statuses}
                />
            )}
        </div>
    )
}

