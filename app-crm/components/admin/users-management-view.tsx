"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { Search, Shield, UserCheck, UserX, Loader2, ChevronRight, Plus } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { usersApi, permissionsApi, rolesApi } from "@/lib/api/users"
import type { User, Permission, AuditLog, Role } from "@/lib/types/users"
import { CreateUserDialog } from "./create-user-dialog"
import { useAuthStore } from "@/lib/store/auth-store"

// Permission matrix structure
interface PermissionMatrix {
    [resource: string]: {
        create?: string
        view?: string
        edit?: string
        delete?: string
        import?: string
        export?: string
        manage?: string
        [key: string]: string | undefined
    }
}

export function UsersManagementView() {
    const currentUser = useAuthStore((state) => state.user)
    const [users, setUsers] = useState<User[]>([])
    const [selectedUser, setSelectedUser] = useState<User | null>(null)
    const [userPermissions, setUserPermissions] = useState<Permission[]>([])
    const [allPermissions, setAllPermissions] = useState<Permission[]>([])
    const [searchTerm, setSearchTerm] = useState("")
    const [roleFilter, setRoleFilter] = useState<string>("all")
    const [statusFilter, setStatusFilter] = useState<string>("all")
    const [activeTab, setActiveTab] = useState<"permissions" | "profile" | "activity">("permissions")
    const [isLoading, setIsLoading] = useState(true)
    const [isLoadingPermissions, setIsLoadingPermissions] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [userAuditLogs, setUserAuditLogs] = useState<AuditLog[]>([])
    const [isLoadingAuditLogs, setIsLoadingAuditLogs] = useState(false)
    const [availableRoles, setAvailableRoles] = useState<Role[]>([])
    const [isEditingRole, setIsEditingRole] = useState(false)
    const [selectedRoleId, setSelectedRoleId] = useState<string>("")
    const [showCreateDialog, setShowCreateDialog] = useState(false)

    useEffect(() => {
        fetchUsers()
        fetchAllPermissions()
        fetchAvailableRoles()
    }, [])

    useEffect(() => {
        if (selectedUser) {
            fetchUserPermissions(selectedUser.id)
            if (activeTab === "activity") {
                fetchUserAuditLogs(selectedUser.id)
            }
        }
    }, [selectedUser, activeTab])

    const fetchUsers = async () => {
        try {
            setIsLoading(true)
            const response = await usersApi.getAll({ search: searchTerm || undefined })
            setUsers(response.data)
        } catch (error) {
            toast.error("Failed to load users")
            console.error(error)
        } finally {
            setIsLoading(false)
        }
    }

    const fetchAllPermissions = async () => {
        try {
            const response = await permissionsApi.getAll()
            setAllPermissions(response.data)
        } catch (error) {
            console.error("Failed to load permissions:", error)
        }
    }

    const fetchUserPermissions = async (userId: string) => {
        try {
            setIsLoadingPermissions(true)
            const response = await permissionsApi.getUserPermissions(userId)
            setUserPermissions(response.data)
        } catch (error) {
            toast.error("Failed to load user permissions")
            console.error(error)
        } finally {
            setIsLoadingPermissions(false)
        }
    }

    const fetchUserAuditLogs = async (userId: string) => {
        try {
            setIsLoadingAuditLogs(true)
            const response = await usersApi.getAuditLogs(userId, { limit: 50 })
            setUserAuditLogs(response.data)
        } catch (error) {
            console.error("Failed to load audit logs:", error)
            setUserAuditLogs([])
        } finally {
            setIsLoadingAuditLogs(false)
        }
    }

    const fetchAvailableRoles = async () => {
        try {
            const response = await rolesApi.getAll()
            setAvailableRoles(response.data)
        } catch (error) {
            console.error("Failed to load roles:", error)
            toast.error("Failed to load roles")
        }
    }

    const handleRoleEdit = () => {
        setSelectedRoleId(selectedUser?.role_id || "")
        setIsEditingRole(true)
    }

    const handleRoleSave = async () => {
        if (!selectedUser || !selectedRoleId) return

        try {
            setIsSaving(true)
            await usersApi.updateRole(selectedUser.id, selectedRoleId)

            // Update local state
            const updatedRole = availableRoles.find(r => r.id === selectedRoleId)
            setUsers(prev => prev.map(u =>
                u.id === selectedUser.id
                    ? { ...u, role_id: selectedRoleId, role_name: updatedRole?.name }
                    : u
            ))
            setSelectedUser(prev => prev ? {
                ...prev,
                role_id: selectedRoleId,
                role_name: updatedRole?.name
            } : null)

            setIsEditingRole(false)
            toast.success("Role updated successfully")
        } catch (error) {
            console.error("Failed to update role:", error)
            toast.error("Failed to update role")
        } finally {
            setIsSaving(false)
        }
    }

    const handleRoleCancel = () => {
        setIsEditingRole(false)
        setSelectedRoleId("")
    }

    const handleTogglePermission = useCallback(async (permissionSlug: string, currentlyHas: boolean) => {
        if (!selectedUser) return

        if (currentUser?.id === selectedUser.id) {
            toast.error("You cannot modify your own permissions")
            return
        }

        // Mapping for Global to Own permissions
        const globalToOwnMapping: Record<string, string> = {
            'view_all_deals': 'view_deals',
            'edit_all_deals': 'edit_deal',
            'manage_all_deals': 'move_own_deals',
            'delete_all_deals': 'delete_deal',
            'assign_all_deals': 'assign_deal'
        }

        const targetSlugs = [permissionSlug]

        // If granting a Global permission, also grant the Own one
        const ownSlug = globalToOwnMapping[permissionSlug]
        if (!currentlyHas && ownSlug && !userPermissions.some(p => p.slug === ownSlug)) {
            targetSlugs.push(ownSlug)
        }

        // Optimistic UI update
        if (currentlyHas) {
            setUserPermissions(prev => prev.filter(p => !targetSlugs.includes(p.slug)))
            toast.error("Permission revoked")
        } else {
            const newPerms = allPermissions
                .filter(p => targetSlugs.includes(p.slug))
                .map(p => ({ ...p, source: 'custom_grant' as const }))

            setUserPermissions(prev => {
                const unique = [...prev]
                newPerms.forEach(np => {
                    if (!unique.some(p => p.slug === np.slug)) {
                        unique.push(np)
                    }
                })
                return unique
            })
            toast.success(targetSlugs.length > 1 ? `Granted ${targetSlugs.length} permissions` : "Permission granted")
        }

        try {
            if (currentlyHas) {
                await permissionsApi.revokePermission(selectedUser.id, permissionSlug)
            } else {
                for (const targetSlug of targetSlugs) {
                    await permissionsApi.grantPermission(selectedUser.id, targetSlug)
                }
            }
        } catch (error) {
            // Revert on error
            if (currentlyHas) {
                const revertedPerms = allPermissions
                    .filter(p => targetSlugs.includes(p.slug))
                    .map(p => ({ ...p, source: 'custom_grant' as const }))
                setUserPermissions(prev => [...prev, ...revertedPerms])
            } else {
                setUserPermissions(prev => prev.filter(p => !targetSlugs.includes(p.slug)))
            }
            toast.error("Failed to update permission")
            console.error(error)
        }
    }, [selectedUser, allPermissions, userPermissions, currentUser])

    // Build permission matrix from available permissions
    const permissionMatrix = useMemo(() => {
        const matrix: PermissionMatrix = {}

        // Helper function to normalize resource name (handle singular/plural)
        const normalizeResource = (resource: string): string => {
            const pluralMap: Record<string, string> = {
                'companies': 'company',
                'contacts': 'contact',
                'deals': 'deal',
                'leads': 'lead',
                'tickets': 'ticket',
                'campaigns': 'campaign',
                'activities': 'activity',
                'users': 'user',
                'roles': 'role',
                'products': 'product',
                'tasks': 'task',
                'events': 'event',
                'emails': 'email',
                'documents': 'document',
                'notes': 'note',
                'pipelines': 'pipeline',
                'stages': 'stage',
            }
            return pluralMap[resource] || resource
        }

        allPermissions.forEach(perm => {
            const slug = perm.slug
            let action = ''
            let resource = ''

            // Handle Deals explicitly to prevent splitting into multiple rows
            if (slug.includes('deal')) {
                const isAll = slug.includes('_all_') || slug === 'manage_all_deals' || slug === 'assign_all_deals'
                resource = isAll ? 'deal_all' : 'deal_own'

                if (slug.startsWith('view')) action = 'view'
                else if (slug.startsWith('create')) action = 'create'
                else if (slug.startsWith('edit')) action = 'edit'
                else if (slug.startsWith('delete')) action = 'delete'
                else if (slug.includes('move') || slug.includes('manage')) action = 'move'
                else if (slug.startsWith('import')) action = 'import'
                else if (slug.startsWith('export')) action = 'export'
                else if (slug.startsWith('assign')) action = 'assign'
                else action = slug.split('_')[0]
            } else {
                // Default logic for other resources
                const parts = slug.split('_')
                if (parts.length < 2) return
                action = parts[0]
                resource = normalizeResource(parts.slice(1).join('_'))
            }

            // Hide import/export for deals as per user request
            if (resource.startsWith('deal') && (action === 'import' || action === 'export')) {
                return
            }

            // Hide create for global deals as per user request
            if (resource === 'deal_all' && action === 'create') {
                return
            }

            if (!matrix[resource]) {
                matrix[resource] = {}
            }
            matrix[resource][action] = slug
        })

        return matrix
    }, [allPermissions])

    const hasPermission = useCallback((slug: string) => {
        return userPermissions.some(p => p.slug === slug)
    }, [userPermissions])

    const getPermissionSource = useCallback((slug: string) => {
        const perm = userPermissions.find(p => p.slug === slug)
        return perm?.source || null
    }, [userPermissions])

    const getUserInitials = (user: User) => {
        const first = user.first_name?.charAt(0) || user.email.charAt(0)
        const last = user.last_name?.charAt(0) || ""
        return (first + last).toUpperCase()
    }

    const getUserFullName = (user: User) => {
        if (user.first_name || user.last_name) {
            return `${user.first_name || ""} ${user.last_name || ""}`.trim()
        }
        return user.email
    }

    const formatResourceName = (resource: string) => {
        const specialNames: Record<string, string> = {
            'contact': 'Contacts',
            'company': 'Companies',
            'deal_own': 'Deals (Own)',
            'deal_all': 'Deals (Global)',
            'lead': 'Leads',
            'task': 'Tasks',
            'campaign': 'Campaigns',
            'ticket': 'Tickets',
            'product': 'Products',
            'pipeline': 'Pipelines',
            'stage': 'Stages',
            'user': 'Users',
            'role': 'Roles',
            'document': 'Documents',
            'email': 'Emails',
            'event': 'Events',
            'note': 'Notes',
            'calendar': 'Calendar',
            'audit_logs': 'Audit Logs',
            'public_apis': 'Public APIs',
            'settings': 'Settings',
            'integrations': 'Integrations',
            'billing': 'Billing',
            'email_template': 'Email Templates',
            'reports': 'Reports',
        }

        if (specialNames[resource]) {
            return specialNames[resource]
        }

        return resource
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')
    }

    const filteredUsers = useMemo(() => {
        return users.filter(user => {
            const matchesSearch = searchTerm === "" ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (user.first_name && user.first_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (user.last_name && user.last_name.toLowerCase().includes(searchTerm.toLowerCase()))

            const matchesRole = roleFilter === "all" || user.role_name === roleFilter
            const matchesStatus = statusFilter === "all" ||
                (statusFilter === "active" && user.is_active) ||
                (statusFilter === "inactive" && !user.is_active)

            return matchesSearch && matchesRole && matchesStatus
        })
    }, [users, searchTerm, roleFilter, statusFilter])

    const uniqueRoles = useMemo(() => {
        return Array.from(new Set(users.map(u => u.role_name).filter(Boolean)))
    }, [users])

    const operations = [
        { key: 'view', label: 'View', color: 'text-blue-600' },
        { key: 'create', label: 'Create', color: 'text-green-600' },
        { key: 'edit', label: 'Update', color: 'text-yellow-600' },
        { key: 'delete', label: 'Delete', color: 'text-red-600' },
        { key: 'import', label: 'Import', color: 'text-purple-600' },
        { key: 'export', label: 'Export', color: 'text-indigo-600' },
        { key: 'move', label: 'Move', color: 'text-amber-600' },
        { key: 'manage', label: 'Manage', color: 'text-gray-600' },
        { key: 'assign', label: 'Assign', color: 'text-cyan-600' },
        { key: 'convert', label: 'Convert', color: 'text-pink-600' },
        { key: 'close', label: 'Close', color: 'text-orange-600' },
        { key: 'upload', label: 'Upload', color: 'text-teal-600' },
        { key: 'share', label: 'Share', color: 'text-violet-600' },
        { key: 'send', label: 'Send', color: 'text-rose-600' },
        { key: 'use', label: 'Use', color: 'text-lime-600' },
    ]

    const sortedResources = useMemo(() => {
        return Object.keys(permissionMatrix).sort((a, b) =>
            formatResourceName(a).localeCompare(formatResourceName(b))
        )
    }, [permissionMatrix])

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        )
    }

    return (
        <div className="flex h-[calc(100vh-120px)] bg-gray-50">
            {/* Left Panel - Users List */}
            <div className="w-80 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b border-gray-200 flex-shrink-0">
                    <div className="flex items-center justify-between mb-4">
                        <h1 className="text-xl font-bold text-gray-900">Users</h1>
                        <button
                            onClick={() => setShowCreateDialog(true)}
                            className="bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1.5 text-sm font-medium"
                        >
                            <Plus size={16} />
                            Add User
                        </button>
                    </div>

                    {/* Search */}
                    <div className="relative mb-3">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search users..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* Filters */}
                    <div className="flex gap-2">
                        <select
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="all">All Roles</option>
                            {uniqueRoles.map(role => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>

                {/* Users List */}
                <div className="flex-1 overflow-y-auto">
                    {filteredUsers.length === 0 ? (
                        <div className="p-4 text-center text-gray-500 text-sm">
                            No users found
                        </div>
                    ) : (
                        <div className="p-2 space-y-1">
                            {filteredUsers.map((user) => (
                                <button
                                    key={user.id}
                                    onClick={() => setSelectedUser(user)}
                                    className={cn(
                                        "w-full p-3 rounded-lg text-left transition-colors",
                                        selectedUser?.id === user.id
                                            ? "bg-blue-50 border-2 border-blue-500"
                                            : "bg-white border border-gray-200 hover:bg-gray-50"
                                    )}
                                >
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className={cn(
                                            "w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm",
                                            user.is_active ? "bg-blue-600" : "bg-gray-400"
                                        )}>
                                            {getUserInitials(user)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-medium text-gray-900 truncate">
                                                {getUserFullName(user)}
                                            </div>
                                            <div className="text-xs text-gray-500 truncate">{user.email}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-gray-600">{user.role_name}</span>
                                        <span className={cn(
                                            "px-2 py-0.5 rounded-full font-medium",
                                            user.is_active
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-700"
                                        )}>
                                            {user.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Right Panel - User Details */}
            <div className="flex-1 flex flex-col">
                {selectedUser ? (
                    <>
                        {/* User Header */}
                        <div className="bg-white border-b border-gray-200 p-6">
                            <div className="flex items-start gap-4">
                                <div className={cn(
                                    "w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-xl",
                                    selectedUser.is_active ? "bg-blue-600" : "bg-gray-400"
                                )}>
                                    {getUserInitials(selectedUser)}
                                </div>
                                <div className="flex-1">
                                    <h2 className="text-2xl font-bold text-gray-900 mb-1">
                                        {getUserFullName(selectedUser)}
                                    </h2>
                                    <p className="text-gray-600 mb-2">{selectedUser.email}</p>
                                    <div className="flex items-center gap-3 text-sm">
                                        <span className="flex items-center gap-1.5 text-gray-700">
                                            <Shield size={16} />
                                            {selectedUser.role_name}
                                        </span>
                                        <span className={cn(
                                            "px-2 py-1 rounded-full text-xs font-medium",
                                            selectedUser.is_active
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-700"
                                        )}>
                                            {selectedUser.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="bg-white border-b border-gray-200 px-6">
                            <div className="flex gap-6">
                                <button
                                    onClick={() => setActiveTab("permissions")}
                                    className={cn(
                                        "py-3 px-1 border-b-2 font-medium text-sm transition-colors",
                                        activeTab === "permissions"
                                            ? "border-blue-600 text-blue-600"
                                            : "border-transparent text-gray-600 hover:text-gray-900"
                                    )}
                                >
                                    Permissions
                                </button>
                                <button
                                    onClick={() => setActiveTab("profile")}
                                    className={cn(
                                        "py-3 px-1 border-b-2 font-medium text-sm transition-colors",
                                        activeTab === "profile"
                                            ? "border-blue-600 text-blue-600"
                                            : "border-transparent text-gray-600 hover:text-gray-900"
                                    )}
                                >
                                    Profile
                                </button>
                                <button
                                    onClick={() => setActiveTab("activity")}
                                    className={cn(
                                        "py-3 px-1 border-b-2 font-medium text-sm transition-colors",
                                        activeTab === "activity"
                                            ? "border-blue-600 text-blue-600"
                                            : "border-transparent text-gray-600 hover:text-gray-900"
                                    )}
                                >
                                    Activities
                                </button>
                            </div>
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-hidden">
                            {activeTab === "permissions" && (
                                <div className="h-full p-6 flex flex-col">
                                    {isLoadingPermissions ? (
                                        <div className="flex items-center justify-center h-64">
                                            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                                        </div>
                                    ) : (
                                        <div className="flex-1 overflow-auto bg-white rounded-lg border border-gray-200">
                                            <table className="w-full border-collapse">
                                                <thead className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white sticky top-0 z-20">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left text-sm font-semibold sticky left-0 top-0 bg-gradient-to-r from-blue-600 to-indigo-600 z-30">
                                                            Resource
                                                        </th>
                                                        {operations.map(op => (
                                                            <th key={op.key} className="px-3 py-3 text-center text-sm font-semibold min-w-[80px]">
                                                                {op.label}
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {sortedResources.map((resource, idx) => (
                                                        <tr
                                                            key={resource}
                                                            className={cn(
                                                                "border-b border-gray-200 hover:bg-blue-50/50 transition-colors",
                                                                idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                                                            )}
                                                        >
                                                            <td className="px-4 py-3 font-medium text-gray-900 sticky left-0 bg-inherit z-10">
                                                                {formatResourceName(resource)}
                                                            </td>
                                                            {operations.map(op => {
                                                                const permSlug = permissionMatrix[resource]?.[op.key]
                                                                const hasPerm = permSlug ? hasPermission(permSlug) : false
                                                                const source = permSlug ? getPermissionSource(permSlug) : null

                                                                return (
                                                                    <td key={op.key} className="px-3 py-3 text-center">
                                                                        {permSlug ? (
                                                                            <div className="flex items-center justify-center gap-1">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={hasPerm}
                                                                                    onChange={() => handleTogglePermission(permSlug, hasPerm)}
                                                                                    disabled={isSaving || source === 'role' || currentUser?.id === selectedUser.id}
                                                                                    className={cn(
                                                                                        "w-4 h-4 border-gray-300 rounded focus:ring-blue-500 cursor-pointer",
                                                                                        (source === 'role' || currentUser?.id === selectedUser.id) ? "text-blue-400 cursor-not-allowed" : "text-blue-600"
                                                                                    )}
                                                                                    title={currentUser?.id === selectedUser.id ? 'You cannot change your own permissions' : source === 'role' ? 'From role' : source === 'custom_grant' ? 'Custom grant' : source === 'custom_revoke' ? 'Custom revoke' : ''}
                                                                                />
                                                                                {source === 'role' && (
                                                                                    <Shield size={12} className="text-blue-400" title="From role" />
                                                                                )}
                                                                            </div>
                                                                        ) : (
                                                                            <span className="text-gray-300">—</span>
                                                                        )}
                                                                    </td>
                                                                )
                                                            })}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === "profile" && (
                                <div className="h-full overflow-auto p-6">
                                    <div className="max-w-2xl">
                                        <h3 className="text-lg font-semibold text-gray-900 mb-6">User Profile</h3>

                                        <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-200">
                                            <div className="p-4 grid grid-cols-3 gap-4">
                                                <div className="text-sm font-medium text-gray-500">First Name</div>
                                                <div className="col-span-2 text-sm text-gray-900">{selectedUser.first_name || '-'}</div>
                                            </div>
                                            <div className="p-4 grid grid-cols-3 gap-4">
                                                <div className="text-sm font-medium text-gray-500">Last Name</div>
                                                <div className="col-span-2 text-sm text-gray-900">{selectedUser.last_name || '-'}</div>
                                            </div>
                                            <div className="p-4 grid grid-cols-3 gap-4">
                                                <div className="text-sm font-medium text-gray-500">Email</div>
                                                <div className="col-span-2 text-sm text-gray-900">{selectedUser.email}</div>
                                            </div>
                                            <div className="p-4 grid grid-cols-3 gap-4">
                                                <div className="text-sm font-medium text-gray-500">Role</div>
                                                <div className="col-span-2">
                                                    {isEditingRole ? (
                                                        <div className="flex items-center gap-2">
                                                            <select
                                                                value={selectedRoleId}
                                                                onChange={(e) => setSelectedRoleId(e.target.value)}
                                                                className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                disabled={isSaving}
                                                            >
                                                                <option value="">Select role...</option>
                                                                {availableRoles.map(role => (
                                                                    <option key={role.id} value={role.id}>
                                                                        {role.name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                            <button
                                                                onClick={handleRoleSave}
                                                                disabled={isSaving || !selectedRoleId}
                                                                className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                {isSaving ? "Saving..." : "Save"}
                                                            </button>
                                                            <button
                                                                onClick={handleRoleCancel}
                                                                disabled={isSaving}
                                                                className="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2">
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                                                                <Shield size={12} />
                                                                {selectedUser.role_name || 'No role'}
                                                            </span>
                                                            {currentUser?.id !== selectedUser.id ? (
                                                                <button
                                                                    onClick={handleRoleEdit}
                                                                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                                                                >
                                                                    Edit
                                                                </button>
                                                            ) : (
                                                                <span className="text-[10px] text-gray-400 italic">(You cannot change your own role)</span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="p-4 grid grid-cols-3 gap-4">
                                                <div className="text-sm font-medium text-gray-500">Status</div>
                                                <div className="col-span-2">
                                                    <span className={cn(
                                                        "inline-flex px-2.5 py-1 rounded-full text-xs font-medium",
                                                        selectedUser.is_active
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-gray-100 text-gray-700"
                                                    )}>
                                                        {selectedUser.is_active ? "Active" : "Inactive"}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="p-4 grid grid-cols-3 gap-4">
                                                <div className="text-sm font-medium text-gray-500">Joined</div>
                                                <div className="col-span-2 text-sm text-gray-900">
                                                    {new Date(selectedUser.created_at).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric'
                                                    })}
                                                </div>
                                            </div>
                                            <div className="p-4 grid grid-cols-3 gap-4">
                                                <div className="text-sm font-medium text-gray-500">Last Updated</div>
                                                <div className="col-span-2 text-sm text-gray-900">
                                                    {new Date(selectedUser.updated_at).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric'
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === "activity" && (
                                <div className="h-full overflow-auto p-6">
                                    <div className="max-w-4xl">
                                        <h3 className="text-lg font-semibold text-gray-900 mb-6">User Activities</h3>

                                        {isLoadingAuditLogs ? (
                                            <div className="flex items-center justify-center py-12">
                                                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                                            </div>
                                        ) : userAuditLogs.length === 0 ? (
                                            <div className="text-center py-12 text-gray-500">
                                                <Shield size={48} className="mx-auto mb-4 text-gray-300" />
                                                <p className="text-sm">No activities found for this user</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-4">
                                                {userAuditLogs.map((log, index) => (
                                                    <div key={log.id} className="relative pl-8 pb-4">
                                                        {index !== userAuditLogs.length - 1 && (
                                                            <div className="absolute left-2 top-6 bottom-0 w-0.5 bg-gray-200"></div>
                                                        )}
                                                        <div className={cn(
                                                            "absolute left-0 top-1 w-4 h-4 rounded-full border-2 border-white",
                                                            log.action === 'CREATE' ? "bg-green-500" :
                                                                log.action === 'UPDATE' ? "bg-blue-500" :
                                                                    log.action === 'DELETE' ? "bg-red-500" :
                                                                        log.action === 'PERMISSION_CHANGE' ? "bg-purple-500" :
                                                                            "bg-gray-400"
                                                        )}></div>
                                                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                                                            <div className="flex items-start justify-between mb-2">
                                                                <div className="flex items-center gap-2">
                                                                    <span className={cn(
                                                                        "px-2 py-0.5 rounded text-xs font-medium",
                                                                        log.action === 'CREATE' ? "bg-green-100 text-green-700" :
                                                                            log.action === 'UPDATE' ? "bg-blue-100 text-blue-700" :
                                                                                log.action === 'DELETE' ? "bg-red-100 text-red-700" :
                                                                                    log.action === 'PERMISSION_CHANGE' ? "bg-purple-100 text-purple-700" :
                                                                                        "bg-gray-100 text-gray-700"
                                                                    )}>
                                                                        {log.action}
                                                                    </span>
                                                                    {log.entity_table && (
                                                                        <span className="text-xs text-gray-500">
                                                                            {log.entity_table.replace(/_/g, ' ')}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span className="text-xs text-gray-500">
                                                                    {new Date(log.created_at).toLocaleString('en-US', {
                                                                        month: 'short',
                                                                        day: 'numeric',
                                                                        year: 'numeric',
                                                                        hour: '2-digit',
                                                                        minute: '2-digit'
                                                                    })}
                                                                </span>
                                                            </div>
                                                            {log.new_values && Object.keys(log.new_values).length > 0 && (
                                                                <div className="text-sm text-gray-700 mt-2 flex flex-wrap gap-2">
                                                                    {Object.entries(log.new_values).slice(0, 3).map(([key, value]) => (
                                                                        <span key={key} className="inline-flex items-center gap-1 text-xs">
                                                                            <span className="font-medium text-gray-600">{key}:</span>
                                                                            <span className="text-gray-900">{String(value).substring(0, 30)}</span>
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-gray-500">
                        <div className="text-center">
                            <UserCheck size={48} className="mx-auto mb-4 text-gray-300" />
                            <p>Select a user to view details</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Create User Dialog */}
            <CreateUserDialog
                open={showCreateDialog}
                onClose={() => setShowCreateDialog(false)}
                onSuccess={() => {
                    fetchUsers()
                    setShowCreateDialog(false)
                }}
                availableRoles={availableRoles}
            />
        </div>
    )
}
