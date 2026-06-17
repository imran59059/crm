"use client"

import { useState, useEffect, useMemo } from "react"
import { Plus, Filter, Upload, Download, Search, Mail, Phone, Building2, MoreVertical, Trash2, Edit2, Loader2, UserCheck, Calendar, Briefcase, Globe, User, Hash, DollarSign, ArrowLeft, ArrowRight, List, Zap, Cross, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
    useLeads,
    useCreateLead,
    useUpdateLeadStatus,
    useConvertLead,
    useBulkUpdateLeadStatus,
    useBulkDeleteLeads,
    useImportLeads,
    useLeadLists,
    useCreateLeadList,
    useUpdateLeadList,
    useDeleteLeadList,
    useUpdateLead,
    useBulkAssignLeads,
    useBulkAddLeadsToList
} from "@/hooks/queries/use-leads"
import { sequenceApi, Sequence } from "@/lib/api/sequences"
import { useStatuses } from "@/hooks/queries/use-statuses"
import { useQueryClient } from "@tanstack/react-query"
import { leadsApi } from "@/lib/api/leads"
import { useUsers } from "@/hooks/queries/use-users"
import type { Lead, CreateLeadInput, LeadList } from "@/lib/types/leads"
import { LeadDetails } from "./lead-details"
import * as XLSX from "xlsx"

import { DataTable } from "@/components/shared/data-table"
import { getLeadColumns } from "@/components/leads-columns"
import { RowSelectionState, SortingState } from "@tanstack/react-table"
import { useLoadingStore } from "@/lib/store/use-loading-store"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"
import { useDrawerStore } from "@/hooks/use-drawer-store"
import { CreateLeadForm } from "./leads/create-lead-form"
import { useAuthStore } from "@/lib/store/auth-store"

const DEFAULT_STATUS_COLOR = "bg-muted text-muted-foreground border-border"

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

const EMPTY_ARRAY: any[] = []

export function LeadsView() {
    const [selectedListId, setSelectedListId] = useState<string>("all")
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(20)
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState<string>("all")
    const [sourceFilter, setSourceFilter] = useState<string>("all")
    const [qualityFilter, setQualityFilter] = useState<string>("all")
    const [sorting, setSorting] = useState<SortingState>([])

    // Reset page to 1 on filter/search/sort/limit changes
    useEffect(() => {
        setPage(1)
    }, [searchQuery, statusFilter, sourceFilter, qualityFilter, selectedListId, sorting, limit])

    const { data: leadsResponse, isLoading: isLoadingLeads, refetch } = useLeads({
        list_id: selectedListId === "all" ? undefined : selectedListId || undefined,
        page,
        limit,
        search: searchQuery || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
        source: sourceFilter === "all" ? undefined : sourceFilter,
        lead_quality: qualityFilter === "all" ? undefined : qualityFilter,
        sortBy: sorting[0]?.id,
        sortOrder: sorting[0] ? (sorting[0].desc ? 'desc' : 'asc') : undefined
    })
    const leads = leadsResponse?.data || EMPTY_ARRAY
    const totalLeads = leadsResponse?.total || 0
    const totalPages = leadsResponse?.totalPages || 0
    const { data: allLeadsResponse } = useLeads()
    const allLeads = allLeadsResponse?.data || EMPTY_ARRAY
    const { data: statuses = EMPTY_ARRAY } = useStatuses()
    const { data: users = EMPTY_ARRAY } = useUsers()
    const openDrawer = useDrawerStore((state) => state.openDrawer)
    const closeDrawer = useDrawerStore((state) => state.closeDrawer)

    const hasPermission = useAuthStore((state) => state.hasPermission)
    const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)

    const canCreateLead = hasPermission("create_lead")
    const canEditLead = hasPermission("edit_lead")
    const canDeleteLead = hasPermission("delete_lead")
    const canImportLeads = hasPermission("import_lead")
    const canExportLeads = hasPermission("export_lead")
    const canAssignLead = hasPermission("assign_lead")
    const canConvertLead = hasPermission("convert_lead")


    const { startLoading, stopLoading } = useLoadingStore()
    const showSkeleton = useDelayedLoading(isLoadingLeads)

    // Lead Lists states
    const { data: leadListsData = EMPTY_ARRAY, isLoading: isLoadingLists } = useLeadLists()
    const [isCreateListOpen, setIsCreateListOpen] = useState(false)
    const [newListName, setNewListName] = useState("")
    const [newListDesc, setNewListDesc] = useState("")
    const [listToEdit, setListToEdit] = useState<LeadList | null>(null)
    const [editListName, setEditListName] = useState("")
    const [editListDesc, setEditListDesc] = useState("")
    const [listToDelete, setListToDelete] = useState<LeadList | null>(null)
    const [isDeleteListOpen, setIsDeleteListOpen] = useState(false)

    // Mutations
    const createLeadMutation = useCreateLead()
    const updateStatusMutation = useUpdateLeadStatus()
    const convertLeadMutation = useConvertLead()
    const bulkUpdateStatusMutation = useBulkUpdateLeadStatus()
    const bulkDeleteLeadsMutation = useBulkDeleteLeads()
    const bulkAssignMutation = useBulkAssignLeads()
    const bulkAddToListMutation = useBulkAddLeadsToList()
    const importLeadsMutation = useImportLeads()
    const createListMutation = useCreateLeadList()
    const updateListMutation = useUpdateLeadList()
    const deleteListMutation = useDeleteLeadList()
    const updateLeadMutation = useUpdateLead()

    const lists = useMemo(() => {
        const allLeadsList = {
            id: "all",
            name: "All Leads",
            description: "All leads in your CRM",
            member_count: allLeadsResponse?.total || 0,
            created_at: new Date().toISOString()
        } as LeadList
        return [allLeadsList, ...leadListsData]
    }, [leadListsData, allLeadsResponse?.total])

    const isAnyMutationPending =
        createLeadMutation.isPending ||
        updateStatusMutation.isPending ||
        convertLeadMutation.isPending ||
        bulkUpdateStatusMutation.isPending ||
        bulkDeleteLeadsMutation.isPending ||
        bulkAssignMutation.isPending ||
        bulkAddToListMutation.isPending ||
        importLeadsMutation.isPending ||
        createListMutation.isPending ||
        updateListMutation.isPending ||
        deleteListMutation.isPending ||
        updateLeadMutation.isPending;


    const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set())

    const rowSelection = useMemo<RowSelectionState>(() => {
        const selection: Record<string, boolean> = {}
        leads.forEach((lead: Lead, idx: number) => {
            if (selectedLeads.has(lead.id)) {
                selection[idx] = true
            }
        })
        return selection
    }, [leads, selectedLeads])

    const onRowSelectionChange = (updater: any) => {
        const newSelection = typeof updater === 'function' ? updater(rowSelection) : updater
        const newSelectedLeads = new Set<string>()
        Object.keys(newSelection).forEach((idx) => {
            if (newSelection[idx]) {
                newSelectedLeads.add(leads[Number(idx)].id)
            }
        })
        setSelectedLeads(newSelectedLeads)
    }



    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const [showConvertDialog, setShowConvertDialog] = useState(false)
    const [showFilters, setShowFilters] = useState(false)
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
    const [selectedLeadIndex, setSelectedLeadIndex] = useState(0)
    const [leadToConvert, setLeadToConvert] = useState<Lead | null>(null)

    // Sequence Add states
    const [sequences, setSequences] = useState<Sequence[]>([])
    const [selectedSequenceId, setSelectedSequenceId] = useState<string>("")
    const [isSequenceDialogOpen, setIsSequenceDialogOpen] = useState(false)
    const [enrollingSequence, setEnrollingSequence] = useState(false)

    const [importSummary, setImportSummary] = useState<{
        total: number;
        valid: number;
        duplicatesInFile: number;
        invalid: number;
        leads: CreateLeadInput[];
    } | null>(null)
    const [showImportConfirm, setShowImportConfirm] = useState(false)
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
    const [showImportDialog, setShowImportDialog] = useState(false)
    const [isImporting, setIsImporting] = useState(false)
    const [importProgress, setImportProgress] = useState<{ current: number; total: number } | null>(null)
    const queryClient = useQueryClient()

    // Handlers
    const handleCreateLead = async (data: CreateLeadInput): Promise<void> => {
        await createLeadMutation.mutateAsync(data, {
            onSuccess: () => {
                setShowCreateDialog(false)
                closeDrawer()
                toast.success("Lead created successfully")
            }
        })
    }

    const handleMoveLead = async (lead: Lead, newListId: string) => {
        const newListIds = newListId === "none" ? [] : [newListId]
        updateLeadMutation.mutate({
            id: lead.id,
            data: {
                list_ids: newListIds
            }
        }, {
            onSuccess: () => {
                toast.success("Lead list updated successfully")
                refetch()
            }
        })
    }

    const handleUpdateOwner = async (leadId: string, newOwnerId: string) => {
        if (!canAssignLead) {
            toast.error("You can't assign this lead")
            return
        }
        updateLeadMutation.mutate({
            id: leadId,
            data: {
                owner_id: newOwnerId === "unassigned" ? undefined : newOwnerId
            }
        }, {
            onSuccess: () => {
                toast.success("Lead owner updated successfully")
                refetch()
            }
        })
    }

    const handleCreateList = async () => {
        if (!newListName.trim()) {
            toast.error("List name is required")
            return
        }
        createListMutation.mutate({ name: newListName, description: newListDesc }, {
            onSuccess: (response) => {
                if (response.success) {
                    setIsCreateListOpen(false)
                    setNewListName("")
                    setNewListDesc("")
                    setSelectedListId(response.data.id)
                }
            }
        })
    }

    const handleUpdateList = async () => {
        if (!listToEdit) return
        if (!editListName.trim()) {
            toast.error("List name is required")
            return
        }
        updateListMutation.mutate({ id: listToEdit.id, name: editListName, description: editListDesc }, {
            onSuccess: (response) => {
                if (response.success) {
                    setListToEdit(null)
                    setEditListName("")
                    setEditListDesc("")
                }
            }
        })
    }

    const handleDeleteList = async () => {
        if (!listToDelete) return
        deleteListMutation.mutate(listToDelete.id, {
            onSuccess: () => {
                if (selectedListId === listToDelete.id) {
                    setSelectedListId("all")
                }
                setListToDelete(null)
                setIsDeleteListOpen(false)
            }
        })
    }


    const handleUpdateStatus = async (leadId: string, newStatusValue: string, remarks?: string, subStatus?: string) => {
        if (!canConvertLead) {
            toast.error("You don't have permission to change status")
            return
        }
        const targetStatus = statuses.find(s => s.value === newStatusValue)
        const isTerminalLost = targetStatus?.category === 'DISQUALIFIED' || targetStatus?.category === 'UNQUALIFIED'
        const isConverted = targetStatus?.category === 'CONVERTED'

        // If status category is CONVERTED, trigger the full conversion flow
        if (isConverted) {
            const lead = leads.find(l => l.id === leadId)
            if (lead) {
                setLeadToConvert(lead)
                setTargetConvertedStatus(newStatusValue)
                setShowConvertDialog(true)
                return
            }
        }

        if (!remarks && isTerminalLost) {
            setDisqualificationModal({
                isOpen: true,
                leadIds: [leadId],
                status: newStatusValue,
                remarks: "",
            })
            return
        }

        updateStatusMutation.mutate({ id: leadId, status: newStatusValue, remarks, sub_status: subStatus }, {
            onSuccess: () => {
                setDisqualificationModal(prev => ({ ...prev, isOpen: false }))
            }
        })
    }

    const handleConvertLead = async () => {
        const lead = leadToConvert || selectedLead
        if (!lead) return

        convertLeadMutation.mutate({
            id: lead.id,
            data: {
                conversion_note: "Lead converted to contact",
                status: targetConvertedStatus || undefined
            }
        }, {
            onSuccess: () => {
                setShowConvertDialog(false)
                setLeadToConvert(null)
                if (selectedLead) {
                    setSelectedLead(null)
                    closeDrawer()
                }
                setTargetConvertedStatus(null)
            }
        })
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
        setShowCreateDialog(false)
        setSelectedLead(lead)
        const index = leads.findIndex((l) => l.id === lead.id)
        setSelectedLeadIndex(index)
    }

    const handleNavigateLead = (index: number) => {
        if (index >= 0 && index < leads.length) {
            const lead = leads[index]
            setSelectedLead(lead)
            setSelectedLeadIndex(index)
        }
    }

    const handleSelectAll = () => {
        if (selectedLeads.size === leads.length && leads.length > 0) {
            setSelectedLeads(new Set())
        } else {
            setSelectedLeads(new Set(leads.map(lead => lead.id)))
        }
    }

    const handleExport = (leadsToExport: Lead[] = leads) => {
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

        bulkDeleteLeadsMutation.mutate(Array.from(selectedLeads), {
            onSuccess: () => {
                setSelectedLeads(new Set())
            }
        })
    }

    const handleDeleteLead = async (leadId: string) => {
        if (!canDeleteLead) {
            toast.error("You don't have permission to delete this lead")
            return
        }
        if (!confirm("Are you sure you want to delete this lead?")) return
        bulkDeleteLeadsMutation.mutate([leadId])
    }

    const handleBulkStatusUpdate = async (newStatusValue: string, remarks?: string) => {
        if (selectedLeads.size === 0) return

        const selectedLeadsList = leads.filter(l => selectedLeads.has(l.id))
        const nonConvertedLeads = selectedLeadsList.filter(l => {
            const statusObj = statuses.find(s => s.value === l.status)
            return statusObj?.category !== 'CONVERTED' && l.status !== 'converted' && l.status !== 'won'
        })
        const convertedLeadsCount = selectedLeadsList.length - nonConvertedLeads.length

        if (nonConvertedLeads.length === 0) {
            toast.error("Status of 'Won' (converted) leads cannot be changed")
            return
        }

        const targetStatus = statuses.find(s => s.value === newStatusValue)
        const isTerminalLost = targetStatus?.category === 'DISQUALIFIED' || targetStatus?.category === 'UNQUALIFIED'

        if (!remarks && isTerminalLost) {
            setDisqualificationModal({
                isOpen: true,
                leadIds: nonConvertedLeads.map(l => l.id),
                status: newStatusValue,
                remarks: "",
            })
            return
        }

        const leadIdsToUpdate = nonConvertedLeads.map(l => l.id)

        bulkUpdateStatusMutation.mutate({ leadIds: leadIdsToUpdate, status: newStatusValue, remarks }, {
            onSuccess: () => {
                setSelectedLeads(new Set())
                setDisqualificationModal(prev => ({ ...prev, isOpen: false }))
                if (convertedLeadsCount > 0) {
                    toast.info(`Updated status for ${leadIdsToUpdate.length} leads. Skipped ${convertedLeadsCount} 'Won' leads.`)
                }
            }
        })
    }

    const handleBulkAssign = async (newOwnerId: string) => {
        if (!canAssignLead) {
            toast.error("You don't have permission to assign leads")
            return
        }
        const ownerId = newOwnerId === "unassigned" ? null : newOwnerId
        bulkAssignMutation.mutate({ leadIds: Array.from(selectedLeads), ownerId }, {
            onSuccess: () => {
                setSelectedLeads(new Set())
            }
        })
    }

    const handleBulkAddToList = async (listId: string) => {
        bulkAddToListMutation.mutate({ leadIds: Array.from(selectedLeads), listId }, {
            onSuccess: () => {
                setSelectedLeads(new Set())
            }
        })
    }

    const handleBulkSequenceEnroll = async () => {
        if (!selectedSequenceId) {
            toast.error("Please select a sequence")
            return
        }
        try {
            setEnrollingSequence(true)
            const res = await sequenceApi.bulkEnroll({
                sequence_id: selectedSequenceId,
                target_type: "lead",
                filters: {
                    lead_ids: Array.from(selectedLeads)
                }
            })
            if (res.success) {
                toast.success(res.message || "Successfully enrolled leads in sequence")
                setSelectedLeads(new Set())
                setIsSequenceDialogOpen(false)
                setSelectedSequenceId("")
            } else {
                toast.error(res.message || "Failed to enroll leads in sequence")
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to enroll leads in sequence")
        } finally {
            setEnrollingSequence(false)
        }
    }

    useEffect(() => {
        const fetchSequences = async () => {
            try {
                const response = await sequenceApi.getAll()
                if (response.success) {
                    setSequences(response.data)
                }
            } catch (error) {
                console.error("Failed to fetch sequences:", error)
            }
        }
        fetchSequences()
    }, [])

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

                if (jsonData.length > 10000) {
                    toast.error(`Maximum 10,000 leads can be imported at once. Your file has ${jsonData.length} leads.`)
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

        const leadsToImport = importSummary.leads
        const chunkSize = 1000
        const totalLeadsCount = leadsToImport.length

        setIsImporting(true)
        setImportProgress({ current: 0, total: totalLeadsCount })

        try {
            let successCount = 0
            for (let i = 0; i < totalLeadsCount; i += chunkSize) {
                const chunk = leadsToImport.slice(i, i + chunkSize)
                const response = await leadsApi.import(chunk)
                if (response.success) {
                    successCount += chunk.length
                    setImportProgress({ current: Math.min(i + chunkSize, totalLeadsCount), total: totalLeadsCount })
                } else {
                    throw new Error(response.message || "Error importing a batch")
                }
            }
            queryClient.invalidateQueries({ queryKey: ["leads"] })
            toast.success(`Successfully imported ${successCount} leads`)
            setShowImportConfirm(false)
            setImportSummary(null)
        } catch (error: any) {
            console.error("Batch import error:", error)
            toast.error(error.message || "An error occurred during batch import")
        } finally {
            setIsImporting(false)
            setImportProgress(null)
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

    // Reset page when filters change
    useEffect(() => {
        setPage(1)
    }, [searchQuery, statusFilter, sourceFilter, qualityFilter, selectedListId])

    // Effects
    useEffect(() => {
        if (selectedLead) {
            const freshLead = leads.find((l: Lead) => l.id === selectedLead.id)
            if (freshLead) setSelectedLead(freshLead)
        }
    }, [leads, selectedLead])

    useEffect(() => {
        if (showCreateDialog) {
            openDrawer({
                title: "Create New Lead",
                description: "Fill in the details to add a new lead to your sales pipeline.",
                size: 'xl',
                icon: (
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 shadow-sm border border-blue-500/20">
                        <Plus className="h-5 w-5" />
                    </div>
                ),
                content: (
                    <CreateLeadForm
                        onSubmit={handleCreateLead}
                        onCancel={() => {
                            setShowCreateDialog(false)
                            closeDrawer()
                        }}
                        sourceOptions={SOURCE_OPTIONS}
                        isPending={createLeadMutation.isPending}
                    />
                ),
                footer: (
                    <div className="flex items-center justify-end gap-3 w-full">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                                setShowCreateDialog(false)
                                closeDrawer()
                            }}
                            className="hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20 dark:hover:text-red-400 transition-colors"
                            disabled={createLeadMutation.isPending}
                        >
                            Discard Changes
                        </Button>
                        <Button
                            type="submit"
                            form="create-lead-form"
                            className="bg-primary/80 hover:bg-primary/50 text-white shadow-lg shadow-blue-200 dark:shadow-none transition-all px-8"
                            disabled={createLeadMutation.isPending}
                        >
                            {createLeadMutation.isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : "Save & Create Lead"}
                        </Button>
                    </div>
                ),
                onClose: () => {
                    setShowCreateDialog(false)
                    closeDrawer()
                }
            })
        }
    }, [showCreateDialog, createLeadMutation.isPending])

    useEffect(() => {
        if (selectedLead) {
            openDrawer({
                title: `${selectedLead.first_name} ${selectedLead.last_name}`,
                description: selectedLead.company_name || "Lead Details",
                badge: (
                    <span className={cn(
                        "px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border",
                        selectedLead.lead_quality === 'hot' ? "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20" :
                            selectedLead.lead_quality === 'warm' ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20" :
                                "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                    )}>
                        {selectedLead.lead_quality || 'cold'}
                    </span>
                ),
                icon: (
                    <div className="w-10 h-10 bg-gradient-to-br from-primary/80 to-primary/50 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-md border-2 border-background">
                        {selectedLead.first_name[0]}{selectedLead.last_name[0]}
                    </div>
                ),
                headerExtras: (
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1 bg-muted/30 px-2 py-1 rounded-md border border-border/50">
                            <span className="text-[10px] font-bold text-muted-foreground whitespace-nowrap">
                                {selectedLeadIndex + 1} of {leads.length}
                            </span>
                        </div>
                        <div className="flex items-center gap-0.5">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                onClick={() => handleNavigateLead(selectedLeadIndex - 1)}
                                disabled={selectedLeadIndex === 0}
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                onClick={() => handleNavigateLead(selectedLeadIndex + 1)}
                                disabled={selectedLeadIndex === leads.length - 1}
                            >
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="flex items-center gap-1 border-l border-border/50 pl-3 ml-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className={cn(
                                    "h-8 w-8",
                                    selectedLead.status === 'converted' ? "text-emerald-500" : "text-muted-foreground hover:text-primary"
                                )}
                                onClick={() => setShowConvertDialog(true)}
                                disabled={selectedLead.status === 'converted'}
                                title="Convert Lead"
                            >
                                <UserCheck className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground"
                            >
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                ),
                size: 'full',
                onClose: () => {
                    setSelectedLead(null)
                    closeDrawer()
                },
                // footer: (
                //     <div className="flex items-center justify-end gap-3 w-full">
                //         <Button
                //             variant="outline"
                //             size="sm"
                //             onClick={() => {
                //                 setSelectedLead(null)
                //                 closeDrawer()
                //             }}
                //         >
                //             Close
                //         </Button>
                //         <Button
                //             size="sm"
                //             className="bg-primary text-primary-foreground"
                //             onClick={() => setShowConvertDialog(true)}
                //             disabled={selectedLead.status === 'converted'}
                //         >
                //             <UserCheck className="h-4 w-4 mr-2" />
                //             Convert to Contact
                //         </Button>
                //     </div>
                // ),
                content: (
                    <LeadDetails
                        lead={selectedLead}
                        onClose={() => {
                            setSelectedLead(null)
                            closeDrawer()
                        }}
                        allLeads={leads}
                        currentIndex={selectedLeadIndex}
                        onNavigate={handleNavigateLead}
                        onUpdate={refetch}
                        onConvert={() => setShowConvertDialog(true)}
                        statuses={statuses}
                        isEmbedded={true}
                    />
                )
            })
        }
    }, [selectedLead, selectedLeadIndex, leads, statuses])

    const columns = useMemo(() => getLeadColumns({
        statuses,
        lists: lists,
        users,
        canEditLead,
        canDeleteLead,
        canAssignLead,
        canCreateLead,
        updatingStatusId: updateStatusMutation.variables?.id,
        onUpdateStatus: (id, status, sub) => handleUpdateStatus(id, status, undefined, sub as any),
        onDeleteLead: (id) => handleDeleteLead(id),
        onMoveLead: (lead, listId) => handleMoveLead(lead, listId),
        onUpdateOwner: (id, owner) => handleUpdateOwner(id, owner),
        onEditLead: (lead) => {
            setSelectedLead(lead)
            setShowCreateDialog(true)
        }
    }), [statuses, lists, users, canEditLead, canDeleteLead, canAssignLead, canCreateLead, updateStatusMutation.variables?.id, handleUpdateStatus, handleDeleteLead, handleMoveLead, handleUpdateOwner])

    return (
        <div className="h-full flex flex-col bg-background">
            {/* Header */}
            <div className="border-b border-border bg-background p-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    {/* Left side - Action buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {canCreateLead && (
                            <Button
                                onClick={() => {
                                    setSelectedLead(null)
                                    setShowCreateDialog(true)
                                }}
                                className="gap-2 bg-primary text-primary-foreground"
                            >
                                <Plus className="h-4 w-4" />
                                <span className="hidden sm:inline">Add New Lead</span>
                                <span className="sm:hidden">New</span>
                            </Button>
                        )}
                        <Button
                            variant={showFilters ? "default" : "outline"}
                            onClick={() => setShowFilters(!showFilters)}
                            className="gap-2"
                        >
                            <Filter className="h-4 w-4" />
                            <span className="hidden sm:inline">Filters</span>
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="gap-2">
                                    <List className="h-4 w-4 text-blue-500" />
                                    <span className="hidden sm:inline">
                                        {selectedListId === "all" ? "All Leads" : lists.find(l => l.id === selectedListId)?.name || "Lists"}
                                    </span>
                                    <span className="sm:hidden">Lists</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-56 rounded-xl shadow-lg border border-border/50">
                                {lists.map((list) => (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <DropdownMenuItem
                                                key={list.id}
                                                className={cn(
                                                    "flex items-center justify-between cursor-pointer text-xs py-2 px-3",
                                                    selectedListId === list.id ? "bg-primary/5 text-primary font-semibold" : ""
                                                )}
                                                onClick={() => setSelectedListId(list.id)}
                                            >
                                                <span className="truncate flex-1">{list.name}</span>
                                                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                                    {list.id !== "all" && (
                                                        <>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-6 w-6 text-muted-foreground hover:text-primary hover:bg-muted"
                                                                onClick={() => {
                                                                    setListToEdit(list)
                                                                    setEditListName(list.name)
                                                                    setEditListDesc(list.description || "")
                                                                }}
                                                            >
                                                                <Edit2 className="h-3 w-3" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-muted"
                                                                onClick={() => {
                                                                    setListToDelete(list)
                                                                    setIsDeleteListOpen(true)
                                                                }}
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                            </Button>
                                                        </>
                                                    )}
                                                    <Badge variant="secondary" className="text-[10px] h-5 min-w-[20px] justify-center px-1">
                                                        {list.member_count || 0}
                                                    </Badge>
                                                </div>
                                            </DropdownMenuItem>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {list.description}
                                        </TooltipContent>
                                    </Tooltip>
                                ))}
                                <DropdownMenuSeparator />
                                {canCreateLead && (
                                    <DropdownMenuItem
                                        className="flex items-center gap-2 text-xs font-semibold text-primary cursor-pointer py-2 px-3 focus:text-primary focus:bg-primary/5"
                                        onClick={() => setIsCreateListOpen(true)}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Create New List
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <div className="relative" onClick={(e) => {
                            e.stopPropagation()
                            if (!canImportLeads) {
                                toast.error("You don't have permission to import leads")
                            }
                        }}>
                            {canImportLeads && (
                                <>
                                    <input
                                        type="file"
                                        id="csv-import"
                                        className="hidden"
                                        accept=".csv, .xlsx, .xls"
                                        onChange={handleImport}
                                        disabled={isImporting}
                                    />
                                </>
                            )}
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

                    {/* <div className="hidden lg:flex bg-muted/50 p-1 rounded-lg gap-1 border border-border">
                        <button
                            onClick={() => setQualityFilter('all')}
                            className={cn(
                                "px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap",
                                qualityFilter === 'all' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setQualityFilter('hot')}
                            className={cn(
                                "px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap",
                                qualityFilter === 'hot' ? "bg-red-500/10 text-red-600 shadow-sm" : "text-muted-foreground hover:text-red-500"
                            )}
                        >
                            Hot
                        </button>
                        <button
                            onClick={() => setQualityFilter('warm')}
                            className={cn(
                                "px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap",
                                qualityFilter === 'warm' ? "bg-amber-500/10 text-amber-600 shadow-sm" : "text-muted-foreground hover:text-amber-500"
                            )}
                        >
                            Warm
                        </button>
                        <button
                            onClick={() => setQualityFilter('cold')}
                            className={cn(
                                "px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap",
                                qualityFilter === 'cold' ? "bg-blue-500/10 text-blue-600 shadow-sm" : "text-muted-foreground hover:text-blue-500"
                            )}
                        >
                            Cold
                        </button>
                    </div> */}

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:w-64">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search leads..."
                                className="pl-9 h-9"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                {/* Filters Row */}
                {showFilters && (
                    <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-border animate-in slide-in-from-top-2 duration-200">
                        <div className="text-xs font-semibold text-muted-foreground uppercase mr-2">Quick Filters:</div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-[150px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                {statuses.map((status) => (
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
                        <Select value={qualityFilter} onValueChange={setQualityFilter}>
                            <SelectTrigger className="w-[150px]">
                                <SelectValue placeholder="Quality" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Qualities</SelectItem>
                                <SelectItem value="hot">Hot Leads</SelectItem>
                                <SelectItem value="warm">Warm Leads</SelectItem>
                                <SelectItem value="cold">Cold Leads</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </div>

            {/* Long full-width Actions Bar for Bulk operations */}
            {selectedLeads.size > 0 && (
                <div className="bg-primary/5 border-b border-primary/20 px-6 py-2.5 flex items-center justify-between gap-4 animate-in slide-in-from-top duration-200">
                    <div className="flex items-center gap-3">
                        {/* <Checkbox
                            className="border-slate-500"
                            checked={selectedLeads.size === leads.length && leads.length > 0}
                            onCheckedChange={handleSelectAll}
                        /> */}
                        <Button
                            variant="ghost"
                            size="icon-lg"
                            onClick={() => setSelectedLeads(new Set())}
                            className="text-xs h-7 text-muted-foreground hover:text-foreground hover:bg-transparent"
                        >
                            <X className="ml-[-40] size-[20px]" />
                        </Button>

                        <span className="text-xs font-bold text-primary">
                            {selectedLeads.size} leads selected
                        </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* 1. Bulk Assignee */}
                        {canAssignLead && (
                            <Select onValueChange={handleBulkAssign}>
                                <SelectTrigger className="w-[150px] h-8 text-xs bg-background">
                                    <SelectValue placeholder="Bulk Assignee" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="unassigned">Unassigned</SelectItem>
                                    {users.map(user => (
                                        <SelectItem key={user.id} value={user.id}>
                                            {user.first_name} {user.last_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}

                        {/* 2. Bulk List Add */}
                        <Select onValueChange={handleBulkAddToList}>
                            <SelectTrigger className="w-[150px] h-8 text-xs bg-background">
                                <SelectValue placeholder="Bulk List Add" />
                            </SelectTrigger>
                            <SelectContent>
                                {leadListsData.map(list => (
                                    <SelectItem key={list.id} value={list.id}>
                                        {list.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* 3. Bulk Status Change */}
                        <Select onValueChange={(val) => handleBulkStatusUpdate(val)}>
                            <SelectTrigger className="w-[160px] h-8 text-xs bg-background">
                                <SelectValue placeholder="Bulk Status Change" />
                            </SelectTrigger>
                            <SelectContent>
                                {statuses.filter(s => s.is_active).map(status => (
                                    <SelectItem key={status.id} value={status.value}>
                                        {status.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* 4. Sequence Add */}
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 text-xs bg-background hover:bg-secondary hover:text-secondary-foreground transition-all duration-200"
                            onClick={() => setIsSequenceDialogOpen(true)}
                        >
                            <Zap className="h-3.5 w-3.5 text-primary fill-primary" />
                            Sequence Add
                        </Button>

                        {/* 5. Bulk Delete */}
                        {canDeleteLead && (
                            <Button
                                variant="destructive"
                                size="sm"
                                className="h-8 gap-1 text-xs"
                                onClick={handleBulkDelete}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Bulk Delete
                            </Button>
                        )}
                    </div>
                </div>
            )}

            {/* Table - Desktop Only */}
            <div className="flex-1 overflow-hidden hidden md:flex flex-col px-4 pb-4 h-full min-h-0">
                <DataTable
                    columns={columns}
                    data={leads}
                    pageCount={totalPages}
                    pagination={{ pageIndex: page - 1, pageSize: limit }}
                    onPaginationChange={(updater) => {
                        const newState = typeof updater === 'function' ? updater({ pageIndex: page - 1, pageSize: limit }) : updater
                        setPage(newState.pageIndex + 1)
                        setLimit(newState.pageSize)
                    }}
                    rowSelection={rowSelection}
                    onRowSelectionChange={onRowSelectionChange}
                    totalRecords={totalLeads}
                    isLoading={isLoadingLeads || showSkeleton}
                    onRowClick={handleSelectLeadRow}
                    sorting={sorting}
                    onSortingChange={setSorting}
                    initialColumnVisibility={{
                        source: false,
                        creator_name: false,
                    }}
                />
            </div>

            {/* Card View - Mobile Only */}
            <div className="flex-1 overflow-auto md:hidden p-4">
                {showSkeleton ? (
                    <SkeletonLoader type="contact-row" count={5} />
                ) : isLoadingLeads ? null : (
                    <div className="space-y-3">
                        {leads.map((lead) => {
                            const statusObj = statuses.find(s => s.value === lead.status)
                            const isConverted = statusObj?.category === 'CONVERTED' || lead.status === 'converted'
                            const statusLabel = statusObj?.label || lead.status
                            const statusStyle = isConverted
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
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
                                                <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
                                                    {getLeadInitials(lead)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col gap-0.5">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-semibold text-sm">{getLeadFullName(lead)}</h3>
                                                    <span className={cn(
                                                        "text-[8px] font-black uppercase tracking-wider px-1 py-0.5 rounded",
                                                        lead.lead_quality === 'hot' ? "bg-red-500/10 text-red-600 border border-red-500/20" :
                                                            lead.lead_quality === 'warm' ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" :
                                                                "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                                                    )}>
                                                        {lead.lead_quality || 'Cold'}
                                                    </span>
                                                </div>
                                                {lead.company_name && (
                                                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <Building2 className="h-3 w-3" />
                                                        {lead.company_name}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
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
                                                {lead.status === 'qualified' && (
                                                    <>
                                                        <DropdownMenuSeparator />
                                                        <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                                            Interest Options
                                                        </div>
                                                        <DropdownMenuItem
                                                            className={cn(
                                                                "text-xs cursor-pointer",
                                                                lead.sub_status === 'interested_in_demo' && "bg-primary/10 text-primary font-bold hover:bg-primary/15"
                                                            )}
                                                            onClick={() => handleUpdateStatus(lead.id, 'qualified', undefined, 'interested_in_demo')}
                                                        >
                                                            Interested in Demo
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className={cn(
                                                                "text-xs cursor-pointer",
                                                                lead.sub_status === 'interested_in_proposal' && "bg-primary/10 text-primary font-bold hover:bg-primary/15"
                                                            )}
                                                            onClick={() => handleUpdateStatus(lead.id, 'qualified', undefined, 'interested_in_proposal')}
                                                        >
                                                            Interested in Proposal
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className={cn(
                                                                "text-xs cursor-pointer",
                                                                lead.sub_status === 'interested_to_consume' && "bg-primary/10 text-primary font-bold hover:bg-primary/15"
                                                            )}
                                                            onClick={() => handleUpdateStatus(lead.id, 'qualified', undefined, 'interested_to_consume')}
                                                        >
                                                            Interested to Consume
                                                        </DropdownMenuItem>
                                                    </>
                                                )}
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
                                            <a href={`mailto:${lead.email}`} className="text-primary hover:underline" onClick={(e) => e.stopPropagation()}>
                                                {lead.email}
                                            </a>
                                        </div>
                                        {lead.phone && (
                                            <div className="flex items-center gap-2 text-sm">
                                                <Phone className="h-4 w-4 text-muted-foreground" />
                                                <a href={`tel:${lead.phone}`} className="text-primary hover:underline" onClick={(e) => e.stopPropagation()}>
                                                    {lead.phone}
                                                </a>
                                            </div>
                                        )}
                                    </div>

                                    {/* Status and Source */}
                                    <div className="flex items-center gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
                                        {isConverted ? (
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    "cursor-not-allowed opacity-75",
                                                    statusStyle && typeof statusStyle === 'string' ? statusStyle : ""
                                                )}
                                                style={statusStyle && typeof statusStyle === 'object' ? statusStyle : {}}
                                            >
                                                {statusLabel}
                                                {lead.status === 'qualified' && lead.sub_status && (
                                                    <span className="ml-1 opacity-90 text-[10px] font-semibold">
                                                        • {lead.sub_status === 'interested_in_demo' ? 'Demo' : lead.sub_status === 'interested_in_proposal' ? 'Proposal' : 'Consume'}
                                                    </span>
                                                )}
                                            </Badge>
                                        ) : (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Badge
                                                        variant="outline"
                                                        onClick={(e) => e.stopPropagation()}
                                                        className={cn(
                                                            "cursor-pointer hover:opacity-80 transition-opacity",
                                                            statusStyle && typeof statusStyle === 'string' ? statusStyle : "",
                                                            (updateStatusMutation.isPending && updateStatusMutation.variables?.id === lead.id) && "opacity-50 pointer-events-none"
                                                        )}
                                                        style={statusStyle && typeof statusStyle === 'object' ? statusStyle : {}}
                                                    >
                                                        {(updateStatusMutation.isPending && updateStatusMutation.variables?.id === lead.id) ? (
                                                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                                        ) : null}
                                                        {statusLabel}
                                                        {lead.status === 'qualified' && lead.sub_status && (
                                                            <span className="ml-1 opacity-90 text-[10px] font-semibold">
                                                                • {lead.sub_status === 'interested_in_demo' ? 'Demo' : lead.sub_status === 'interested_in_proposal' ? 'Proposal' : 'Consume'}
                                                            </span>
                                                        )}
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
                                        <div onClick={(e) => e.stopPropagation()}>
                                            <Select
                                                value={lead.list_ids?.[0] || "none"}
                                                onValueChange={(value) => handleMoveLead(lead, value)}
                                            >
                                                <SelectTrigger disabled={!canCreateLead} className="h-6 w-fit text-[10px] rounded bg-muted/60 border-none transition-all px-2 shadow-sm focus:ring-0">
                                                    <SelectValue placeholder="Assign List" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-xl border-border/50">
                                                    <SelectItem value="none" className="text-xs">
                                                        <span>No List</span>
                                                    </SelectItem>
                                                    {lists
                                                        .filter((l) => l.id !== "all")
                                                        .map((list) => (
                                                            <SelectItem key={list.id} value={list.id} className="text-xs">
                                                                <span>{list.name}</span>
                                                            </SelectItem>
                                                        ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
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

                {(!isLoadingLeads && !showSkeleton && leads.length === 0) && (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                        <p className="text-center">No leads found. Try adjusting your filters or create a new lead.</p>
                    </div>
                )}

                {/* Pagination Controls - Mobile */}
                {totalPages > 1 && (
                    <div className="mt-4 flex flex-col items-center gap-3 py-4 border-t border-border">
                        <div className="text-xs text-muted-foreground">
                            Showing {(page - 1) * limit + 1} to {Math.min(page * limit, totalLeads)} of {totalLeads}
                        </div>
                        <div className="flex items-center gap-2 w-full justify-center">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                            >
                                Previous
                            </Button>
                            <span className="text-sm mx-2">Page {page}/{totalPages}</span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page >= totalPages}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Sub-dialogs */}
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
                            disabled={isAnyMutationPending || !disqualificationModal.remarks.trim()}
                        >
                            {isAnyMutationPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm {disqualificationModal.status === 'lost' ? 'Lost' : 'Disqualify'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={showConvertDialog}
                onOpenChange={(open) => {
                    setShowConvertDialog(open)
                    if (!open) setLeadToConvert(null)
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Convert Lead to Contact</DialogTitle>
                        <DialogDescription>
                            {(() => {
                                const lead = leadToConvert || selectedLead
                                if (!lead) return null
                                return (
                                    <>
                                        This will convert <strong>{getLeadFullName(lead)}</strong> into a contact.
                                        {lead.company_name && ` A company record for "${lead.company_name}" will be created if it doesn't exist.`}
                                    </>
                                )
                            })()}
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
                                setLeadToConvert(null)
                            }}
                        >
                            Cancel
                        </Button>
                        <Button onClick={handleConvertLead}>Convert Lead</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={showImportConfirm} onOpenChange={(open) => { if (!isImporting) setShowImportConfirm(open) }}>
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
                                <div className="p-3 bg-muted/50 rounded-lg text-center border border-border">
                                    <div className="text-2xl font-bold text-foreground">{importSummary.total}</div>
                                    <div className="text-xs text-muted-foreground uppercase">Total Rows</div>
                                </div>
                                <div className="p-3 bg-emerald-500/10 rounded-lg text-center border border-emerald-500/20">
                                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{importSummary.valid}</div>
                                    <div className="text-xs text-emerald-600 dark:text-emerald-500 uppercase">Valid Leads</div>
                                </div>
                                <div className="p-3 bg-orange-500/10 rounded-lg text-center border border-orange-500/20">
                                    <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{importSummary.duplicatesInFile}</div>
                                    <div className="text-xs text-orange-600 dark:text-orange-500 uppercase">Duplicates in file</div>
                                </div>
                                <div className="p-3 bg-red-500/10 rounded-lg text-center border border-red-500/20">
                                    <div className="text-2xl font-bold text-red-600 dark:text-red-400">{importSummary.invalid}</div>
                                    <div className="text-xs text-red-600 dark:text-red-500 uppercase">Invalid Rows</div>
                                </div>
                            </div>

                            <div className="text-sm text-blue-600 dark:text-blue-400 bg-blue-500/10 p-3 rounded-lg border border-blue-500/20">
                                <p className="font-medium mb-1">Important Notes:</p>
                                <ul className="list-disc list-inside space-y-1 opacity-80">
                                    <li>Invalid rows missing Name or Email will be ignored.</li>
                                    <li>Duplicates within the file will be automatically merged.</li>
                                    <li>If any email already exists in the system, it will be skipped.</li>
                                </ul>
                            </div>

                            {importProgress && (
                                <div className="space-y-2 pt-2 border-t border-border">
                                    <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                                        <span>Import Progress</span>
                                        <span>{Math.round((importProgress.current / importProgress.total) * 100)}%</span>
                                    </div>
                                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                                        <div
                                            className="bg-primary h-full transition-all duration-300"
                                            style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
                                        />
                                    </div>
                                    <div className="text-[11px] text-center text-muted-foreground">
                                        Imported {importProgress.current} of {importProgress.total} leads. Please do not close this window.
                                    </div>
                                </div>
                            )}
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
                            {isImporting && importProgress
                                ? `Importing (${importProgress.current}/${importProgress.total})...`
                                : "Confirm & Import"
                            }
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Create Lead List Dialog */}
            <Dialog open={isCreateListOpen} onOpenChange={setIsCreateListOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Create New List</DialogTitle>
                        <DialogDescription>
                            Create a new list to group and filter your leads.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="list-name">List Name</Label>
                            <Input
                                id="list-name"
                                placeholder="e.g. High Priority Leads"
                                value={newListName}
                                onChange={(e) => setNewListName(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="list-desc">Description (Optional)</Label>
                            <Textarea
                                id="list-desc"
                                placeholder="e.g. Leads requesting immediate followup"
                                value={newListDesc}
                                onChange={(e) => setNewListDesc(e.target.value)}
                                className="min-h-[80px]"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreateListOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreateList} disabled={createListMutation.isPending}>
                            {createListMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create List
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Lead List Dialog */}
            <Dialog open={!!listToEdit} onOpenChange={(open) => !open && setListToEdit(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Rename List</DialogTitle>
                        <DialogDescription>
                            Update the name and description of your lead list.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-list-name">List Name</Label>
                            <Input
                                id="edit-list-name"
                                value={editListName}
                                onChange={(e) => setEditListName(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-list-desc">Description (Optional)</Label>
                            <Textarea
                                id="edit-list-desc"
                                value={editListDesc}
                                onChange={(e) => setEditListDesc(e.target.value)}
                                className="min-h-[80px]"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setListToEdit(null)}>
                            Cancel
                        </Button>
                        <Button onClick={handleUpdateList} disabled={updateListMutation.isPending}>
                            {updateListMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Lead List Dialog */}
            <Dialog open={isDeleteListOpen} onOpenChange={setIsDeleteListOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="text-destructive">Delete List</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete the list "{listToDelete?.name}"? Leads in this list will not be deleted.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteListOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDeleteList} disabled={deleteListMutation.isPending}>
                            {deleteListMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Delete List
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Sequence Add Dialog */}
            <Dialog open={isSequenceDialogOpen} onOpenChange={setIsSequenceDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Enroll in Sequence</DialogTitle>
                        <DialogDescription>
                            Select an active or paused sequence to enroll the {selectedLeads.size} selected leads.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="sequence-select">Email Sequence</Label>
                            <Select onValueChange={setSelectedSequenceId} value={selectedSequenceId}>
                                <SelectTrigger className="w-full border border-primary" id="sequence-select">
                                    <SelectValue placeholder="Choose an active/paused sequence..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {sequences.filter(s => s.status === 'active' || s.status === 'paused').map(s => (
                                        <SelectItem key={s.id} value={s.id}>
                                            {s.name} ({s.status})
                                        </SelectItem>
                                    ))}
                                    {sequences.filter(s => s.status === 'active' || s.status === 'paused').length === 0 && (
                                        <SelectItem value="none" disabled>No active/paused sequences found</SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => {
                            setIsSequenceDialogOpen(false)
                            setSelectedSequenceId("")
                        }} disabled={enrollingSequence}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleBulkSequenceEnroll}
                            disabled={enrollingSequence || !selectedSequenceId}
                        >
                            {enrollingSequence && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Enroll Leads
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
