"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Users, MapPin, MoreVertical, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { CompanyDetails } from "@/components/company-details"
import { CreateCompanyDialog } from "./companies/create-company-dialog"
import { EditCompanyDialog } from "./companies/edit-company-dialog"
import { companiesApi } from "@/lib/api/companies"
import type { Company } from "@/lib/types/companies"
import { toast } from "sonner"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Edit2, Trash2 } from "lucide-react"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useLoadingStore } from "@/lib/store/use-loading-store"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"

export function CompaniesView() {
    const [companies, setCompanies] = useState<Company[]>([])
    const { startLoading, stopLoading } = useLoadingStore()
    const [isLoadingCompanies, setIsLoadingCompanies] = useState(false)
    const showSkeleton = useDelayedLoading(isLoadingCompanies)
    const [searchTerm, setSearchTerm] = useState("")
    const [filterStatus, setFilterStatus] = useState<"all" | "prospect" | "customer" | "partner">("all")
    const [selectedCompany, setSelectedCompany] = useState<any>(null)
    const [selectedIndex, setSelectedIndex] = useState(0)
    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const [companyToEdit, setCompanyToEdit] = useState<Company | null>(null)
    const [showEditDialog, setShowEditDialog] = useState(false)
    const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

    useEffect(() => {
        fetchCompanies()
    }, [])

    const fetchCompanies = async () => {
        try {
            if (companies.length === 0) setIsLoadingCompanies(true)
            const response = await companiesApi.getAll()
            setCompanies(response.data)
        } catch (error) {
            toast.error("Failed to fetch companies")
            console.error(error)
        } finally {
            setIsLoadingCompanies(false)
        }
    }

    const filteredCompanies = companies.filter((company) => {
        const matchesSearch =
            company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            company.industry?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            company.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            company.country?.toLowerCase().includes(searchTerm.toLowerCase())

        // Note: Backend doesn't have status field, so we'll show all for now
        const matchesStatus = filterStatus === "all"

        return matchesSearch && matchesStatus
    })

    const handleEditCompanyAction = (e: React.MouseEvent, company: Company) => {
        e.stopPropagation()
        setCompanyToEdit(company)
        setShowEditDialog(true)
    }

    const handleDeleteCompanyAction = (e: React.MouseEvent, company: Company) => {
        e.stopPropagation()
        setCompanyToDelete(company)
        setIsDeleteDialogOpen(true)
    }

    const confirmDeleteCompany = async () => {
        if (!companyToDelete) return

        try {
            startLoading("Deleting company...")
            await companiesApi.delete(companyToDelete.id)
            toast.success("Company deleted successfully")
            fetchCompanies()
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Failed to delete company")
            console.error(error)
        } finally {
            setIsDeleteDialogOpen(false)
            setCompanyToDelete(null)
            stopLoading()
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "customer":
                return "bg-green-100 text-green-800"
            case "prospect":
                return "bg-yellow-100 text-yellow-800"
            case "partner":
                return "bg-blue-100 text-blue-800"
            default:
                return "bg-gray-100 text-gray-800"
        }
    }

    const getCompanyInitials = (name: string) => {
        const words = name.split(" ")
        if (words.length >= 2) {
            return `${words[0][0]}${words[1][0]}`.toUpperCase()
        }
        return name.substring(0, 2).toUpperCase()
    }

    const formatRevenue = (revenue?: number) => {
        if (!revenue) return "—"
        if (revenue >= 1000000) {
            return `$${(revenue / 1000000).toFixed(1)}M`
        }
        if (revenue >= 1000) {
            return `$${(revenue / 1000).toFixed(0)}K`
        }
        return `$${revenue}`
    }

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="border-b border-border p-6">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Companies</h1>
                        <p className="text-sm text-muted-foreground mt-1">{companies.length} companies</p>
                    </div>
                    <button
                        onClick={() => setShowCreateDialog(true)}
                        className="bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-all flex items-center gap-2 font-semibold shadow-lg shadow-blue-600/20 active:scale-95"
                    >
                        <Plus size={20} />
                        Add Company
                    </button>
                </div>

                {/* Search and Filter */}
                <div className="flex gap-3">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="Search by company name, industry, or location..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value as "all" | "prospect" | "customer" | "partner")}
                            className="px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="customer">Customer</option>
                            <option value="prospect">Prospect</option>
                            <option value="partner">Partner</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Companies Table */}
            <div className="flex-1 overflow-auto">
                {showSkeleton ? (
                    <SkeletonLoader type="table" count={10} className="p-6" />
                ) : isLoadingCompanies ? null : (
                    <table className="w-full">
                        <thead className="bg-muted border-b border-border sticky top-0">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Company Name
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Industry
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Employees
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Location
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Contacts
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Revenue
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCompanies.map((company, index) => (
                                <tr
                                    key={company.id}
                                    onClick={() => {
                                        setSelectedCompany(company)
                                        setSelectedIndex(index)
                                    }}
                                    className="border-b border-border hover:bg-muted/50 transition-colors cursor-pointer"
                                >
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                                                {getCompanyInitials(company.name)}
                                            </div>
                                            <div>
                                                <p className="font-medium text-foreground">{company.name}</p>
                                                <p className="text-xs text-muted-foreground">{company.website || "—"}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-foreground">{company.industry || "—"}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 text-sm text-foreground">
                                            <Users size={16} className="text-muted-foreground" />
                                            {company.employees?.toLocaleString() || "—"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <MapPin size={16} />
                                            {[company.city, company.country].filter(Boolean).join(", ") || "—"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                            {company.contact_count || 0} contacts
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-medium text-foreground">{formatRevenue(company.revenue)}</td>
                                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button className="text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted">
                                                    <MoreVertical size={18} />
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="rounded-xl border-border shadow-xl w-48">
                                                <DropdownMenuItem
                                                    onClick={(e) => handleEditCompanyAction(e as any, company)}
                                                    className="flex items-center gap-2 py-3 cursor-pointer"
                                                >
                                                    <Edit2 size={16} className="text-blue-500" />
                                                    <span className="font-medium">Edit Details</span>
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={(e) => handleDeleteCompanyAction(e as any, company)}
                                                    className="flex items-center gap-2 py-3 cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                                                >
                                                    <Trash2 size={16} />
                                                    <span className="font-medium">Delete Company</span>
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {(!isLoadingCompanies && !showSkeleton && filteredCompanies.length === 0) && (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                        <p>No companies found. Try adjusting your search or filters.</p>
                    </div>
                )}
            </div>

            {selectedCompany && (
                <CompanyDetails
                    company={selectedCompany}
                    onClose={() => setSelectedCompany(null)}
                    companies={filteredCompanies}
                    currentIndex={selectedIndex}
                    onNavigate={(index) => {
                        setSelectedCompany(filteredCompanies[index])
                        setSelectedIndex(index)
                    }}
                />
            )}

            <CreateCompanyDialog
                open={showCreateDialog}
                onClose={() => setShowCreateDialog(false)}
                onSuccess={fetchCompanies}
            />

            <EditCompanyDialog
                open={showEditDialog}
                onClose={() => {
                    setShowEditDialog(false)
                    setCompanyToEdit(null)
                }}
                onSuccess={fetchCompanies}
                company={companyToEdit}
            />

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent className="rounded-2xl border-none shadow-2xl animate-in zoom-in-95 duration-200">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            <div className="p-2 rounded-full bg-red-50 text-red-500">
                                <Trash2 size={20} />
                            </div>
                            Delete Company?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-slate-500 text-sm py-2">
                            Are you sure you want to delete <span className="font-semibold text-slate-900">"{companyToDelete?.name}"</span>?
                            <br />
                            This action cannot be undone if there are no contacts attached.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:gap-0">
                        <AlertDialogCancel className="rounded-xl border-slate-200 hover:bg-slate-50 transition-colors font-medium">
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmDeleteCompany}
                            className="rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-red-500/20 border-none"
                        >
                            Confirm Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
