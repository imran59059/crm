"use client"

import { useState } from "react"
import { Search, Plus, Users, MapPin, MoreVertical, Loader2, Building2, Globe, TrendingUp, UserCheck, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { CustomerDetails } from "@/components/customer-details"
import { CreateCustomerForm } from "./customers/create-customer-form"
import { EditCustomerForm } from "./customers/edit-customer-form"
import { useCustomers, useDeleteCustomer, useCreateCustomer, useUpdateCustomer } from "@/hooks/queries/use-customers"
import { useDrawerStore } from "@/hooks/use-drawer-store"
import { CreateCustomerFormData } from "@/lib/validations/customers"
import type { Customer } from "@/lib/types/customers"
import { Button } from "@/components/ui/button"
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

export function CustomersView() {
    const { data: customers = [], isLoading: isLoadingCustomers } = useCustomers()
    const { openDrawer, closeDrawer } = useDrawerStore()
    const deleteCustomerMutation = useDeleteCustomer()
    const createCustomerMutation = useCreateCustomer()
    const updateCustomerMutation = useUpdateCustomer()

    const { startLoading, stopLoading } = useLoadingStore()
    const showSkeleton = useDelayedLoading(isLoadingCustomers)
    const [searchTerm, setSearchTerm] = useState("")
    const [filterStatus, setFilterStatus] = useState<"all" | "prospect" | "customer" | "partner">("all")
    const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

    const filteredCustomers = customers.filter((customer) => {
        const matchesSearch =
            customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.industry?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.country?.toLowerCase().includes(searchTerm.toLowerCase())

        // Note: Backend doesn't have status field, so we'll show all for now
        const matchesStatus = filterStatus === "all"

        return matchesSearch && matchesStatus
    })

    const handleShowDetails = (customer: Customer, index: number) => {
        openDrawer({
            title: "Customer Details",
            description: "View and manage customer information",
            size: 'xl',
            content: (
                <CustomerDetails
                    customer={customer}
                    onClose={closeDrawer}
                    customers={filteredCustomers}
                    currentIndex={index}
                    isEmbedded={true}
                    onNavigate={(newIndex) => {
                        handleShowDetails(filteredCustomers[newIndex], newIndex)
                    }}
                />
            )
        })
    }

    const handleAddCustomer = () => {
        openDrawer({
            title: "Add New Customer",
            description: "Create a new customer profile",
            size: 'xl',
            footer: (
                <div className="flex items-center gap-3 w-full">
                    <Button
                        variant="outline"
                        onClick={closeDrawer}
                        className="flex-1 rounded-xl font-bold py-6"
                    >
                        Discard
                    </Button>
                    <Button
                        form="create-customer-form"
                        type="submit"
                        disabled={createCustomerMutation.isPending}
                        className="flex-1 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-6 shadow-lg shadow-primary/20"
                    >
                        {createCustomerMutation.isPending ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Creating...
                            </>
                        ) : (
                            <>
                                <Plus className="h-4 w-4 mr-2" />
                                Create Customer
                            </>
                        )}
                    </Button>
                </div>
            ),
            content: (
                <CreateCustomerForm
                    isPending={createCustomerMutation.isPending}
                    onCancel={closeDrawer}
                    onSubmit={(data: CreateCustomerFormData) => {
                        const cleanData = {
                            ...data,
                            industry: data.industry || undefined,
                            website: data.website || undefined,
                            address: data.address || undefined,
                            city: data.city || undefined,
                            country: data.country || undefined,
                            employees: (data.employees !== undefined && !isNaN(data.employees)) ? data.employees : undefined,
                            revenue: (data.revenue !== undefined && !isNaN(data.revenue)) ? data.revenue : undefined,
                        }
                        createCustomerMutation.mutate(cleanData as any, {
                            onSuccess: () => {
                                closeDrawer()
                            }
                        })
                    }}
                />
            )
        })
    }

    const handleEditCustomerAction = (e: React.MouseEvent, customer: Customer) => {
        e.stopPropagation()
        openDrawer({
            title: "Edit Customer",
            description: `Update profile for ${customer.name}`,
            size: 'xl',
            footer: (
                <div className="flex items-center gap-3 w-full">
                    <Button
                        variant="outline"
                        onClick={closeDrawer}
                        className="flex-1 rounded-xl font-bold py-6"
                    >
                        Cancel
                    </Button>
                    <Button
                        form="edit-customer-form"
                        type="submit"
                        disabled={updateCustomerMutation.isPending}
                        className="flex-1 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-6 shadow-lg shadow-primary/20"
                    >
                        {updateCustomerMutation.isPending ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Updating...
                            </>
                        ) : (
                            <>
                                <UserCheck className="h-4 w-4 mr-2" />
                                Update Customer
                            </>
                        )}
                    </Button>
                </div>
            ),
            content: (
                <EditCustomerForm
                    customer={customer}
                    isPending={updateCustomerMutation.isPending}
                    onCancel={closeDrawer}
                    onSubmit={(data: CreateCustomerFormData) => {
                        const cleanData = {
                            ...data,
                            industry: data.industry || undefined,
                            website: data.website || undefined,
                            address: data.address || undefined,
                            city: data.city || undefined,
                            country: data.country || undefined,
                            employees: (data.employees !== undefined && !isNaN(data.employees)) ? data.employees : undefined,
                            revenue: (data.revenue !== undefined && !isNaN(data.revenue)) ? data.revenue : undefined,
                        }
                        updateCustomerMutation.mutate({ id: customer.id, data: cleanData }, {
                            onSuccess: () => {
                                closeDrawer()
                            }
                        })
                    }}
                />
            )
        })
    }

    const handleDeleteCustomerAction = (e: React.MouseEvent, customer: Customer) => {
        e.stopPropagation()
        setCustomerToDelete(customer)
        setIsDeleteDialogOpen(true)
    }

    const confirmDeleteCustomer = async () => {
        if (!customerToDelete) return

        deleteCustomerMutation.mutate(customerToDelete.id, {
            onSettled: () => {
                setIsDeleteDialogOpen(false)
                setCustomerToDelete(null)
            }
        })
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "customer":
                return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            case "prospect":
                return "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            case "partner":
                return "bg-blue-500/10 text-blue-600 dark:text-blue-400"
            default:
                return "bg-muted text-muted-foreground"
        }
    }

    const getCustomerInitials = (name: string) => {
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
                        <h1 className="text-2xl font-bold text-foreground">Customers</h1>
                        <p className="text-sm text-muted-foreground mt-1">{customers.length} customers</p>
                    </div>
                    <button
                        onClick={handleAddCustomer}
                        className="bg-primary text-primary-foreground px-5 py-2.5 rounded-xl hover:bg-primary/90 transition-all flex items-center gap-2 font-semibold shadow-lg shadow-primary/20 active:scale-95"
                    >
                        <Plus size={20} />
                        Add Customer
                    </button>
                </div>

                {/* Search and Filter */}
                <div className="flex gap-3">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="Search by customer name, industry, or location..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </div>
                    <div className="flex gap-2">
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value as "all" | "prospect" | "customer" | "partner")}
                            className="px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                            <option value="all">All Status</option>
                            <option value="customer">Customer</option>
                            <option value="prospect">Prospect</option>
                            <option value="partner">Partner</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Customers Table */}
            <div className="flex-1 overflow-auto">
                {showSkeleton ? (
                    <SkeletonLoader type="table" count={10} className="p-6" />
                ) : isLoadingCustomers ? null : (
                    <table className="w-full">
                        <thead className="bg-muted border-b border-border sticky top-0">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                    Customer Name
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
                            {filteredCustomers.map((customer, index) => (
                                <tr
                                    key={customer.id}
                                    onClick={() => handleShowDetails(customer, index)}
                                    className="border-b border-border hover:bg-muted/50 transition-colors cursor-pointer"
                                >
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-gradient-to-br from-primary/80 to-primary rounded-full flex items-center justify-center text-primary-foreground text-xs font-semibold">
                                                {getCustomerInitials(customer.name)}
                                            </div>
                                            <div>
                                                <p className="font-medium text-foreground">{customer.name}</p>
                                                <p className="text-xs text-muted-foreground">{customer.website || "—"}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-foreground">{customer.industry || "—"}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 text-sm text-foreground">
                                            <Users size={16} className="text-muted-foreground" />
                                            {customer.employees?.toLocaleString() || "—"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <MapPin size={16} />
                                            {[customer.city, customer.country].filter(Boolean).join(", ") || "—"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                                            {customer.contact_count || 0} contacts
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-medium text-foreground">{formatRevenue(customer.revenue)}</td>
                                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button className="text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted">
                                                    <MoreVertical size={18} />
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="rounded-xl border-border shadow-xl w-48">
                                                <DropdownMenuItem
                                                    onClick={(e) => handleEditCustomerAction(e as any, customer)}
                                                    className="flex items-center gap-2 py-3 cursor-pointer"
                                                >
                                                    <Edit2 size={16} className="text-primary" />
                                                    <span className="font-medium">Edit Details</span>
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={(e) => handleDeleteCustomerAction(e as any, customer)}
                                                    className="flex items-center gap-2 py-3 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                                                >
                                                    <Trash2 size={16} />
                                                    <span className="font-medium">Delete Customer</span>
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {(!isLoadingCustomers && !showSkeleton && filteredCustomers.length === 0) && (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                        <p>No customers found. Try adjusting your search or filters.</p>
                    </div>
                )}
            </div>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent className="rounded-2xl border-none shadow-2xl animate-in zoom-in-95 duration-200">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
                            <div className="p-2 rounded-full bg-destructive/10 text-destructive">
                                <Trash2 size={20} />
                            </div>
                            Delete Customer?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-muted-foreground text-sm py-2">
                            Are you sure you want to delete <span className="font-semibold text-foreground">"{customerToDelete?.name}"</span>?
                            <br />
                            This action cannot be undone if there are no contacts attached.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:gap-0">
                        <AlertDialogCancel className="rounded-xl border-border hover:bg-muted transition-colors font-medium text-foreground">
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmDeleteCustomer}
                            className="rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-destructive/20 border-none"
                        >
                            Confirm Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
