"use client"

import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { Plus, Search, Users, Shield, Trash2, Edit2, Save, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { rolesApi } from "@/lib/api/roles"
import { permissionsApi, usersApi } from "@/lib/api/users"
import { CreateRoleDialog } from "./create-role-dialog"
import type { Role, RolePermission, RoleUser } from "@/lib/types/roles"
import type { Permission, User } from "@/lib/types/users"
import { useAuthStore } from "@/lib/store/auth-store"

interface PermissionMatrix {
    [resource: string]: {
        [action: string]: string
    }
}

export function RolesManagementView() {
    const currentUser = useAuthStore((state) => state.user)
    const [roles, setRoles] = useState<Role[]>([])
    const [selectedRole, setSelectedRole] = useState<Role | null>(null)
    const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([])
    const [roleUsers, setRoleUsers] = useState<RoleUser[]>([])
    const [allPermissions, setAllPermissions] = useState<Permission[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
    const [activeTab, setActiveTab] = useState<"permissions" | "users" | "settings">("permissions")
    const [searchQuery, setSearchQuery] = useState("")
    const [isEditing, setIsEditing] = useState(false)
    const [editedName, setEditedName] = useState("")
    const [editedDescription, setEditedDescription] = useState("")
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const [allUsers, setAllUsers] = useState<User[]>([])
    const [isAssigningUser, setIsAssigningUser] = useState(false)
    const [selectedUserId, setSelectedUserId] = useState<string>("")

    // Load roles
    const loadRoles = useCallback(async () => {
        try {
            const response = await rolesApi.getAll()
            setRoles(response.data)
        } catch (error: any) {
            toast.error("Failed to load roles")
        }
    }, [])

    // Load all permissions
    const loadAllPermissions = useCallback(async () => {
        try {
            const response = await permissionsApi.getAll()
            setAllPermissions(response.data)
        } catch (error: any) {
            toast.error("Failed to load permissions")
        }
    }, [])

    // Load role permissions
    const loadRolePermissions = useCallback(async (roleId: string) => {
        try {
            const response = await rolesApi.getPermissions(roleId)
            setRolePermissions(response.data)
        } catch (error: any) {
            toast.error("Failed to load role permissions")
        }
    }, [])

    // Load role users
    const loadRoleUsers = useCallback(async (roleId: string) => {
        try {
            const response = await rolesApi.getUsers(roleId)
            setRoleUsers(response.data)
        } catch (error: any) {
            toast.error("Failed to load role users")
        }
    }, [])

    // Initial load
    useEffect(() => {
        const init = async () => {
            setIsLoading(true)
            await Promise.all([loadRoles(), loadAllPermissions()])
            setIsLoading(false)
        }
        init()
    }, [loadRoles, loadAllPermissions])

    // Auto-select first role after initial load
    useEffect(() => {
        if (!selectedRole && roles.length > 0) {
            setSelectedRole(roles[0])
        }
    }, [roles, selectedRole])

    // Load role data when selected role changes
    useEffect(() => {
        if (selectedRole) {
            loadRolePermissions(selectedRole.id)
            if (activeTab === "users") {
                loadRoleUsers(selectedRole.id)
            }
        }
    }, [selectedRole, activeTab, loadRolePermissions, loadRoleUsers])

    // Build permission matrix
    const permissionMatrix = useMemo(() => {
        const matrix: PermissionMatrix = {}

        const normalizeResource = (resource: string): string => {
            const pluralMap: Record<string, string> = {
                'contacts': 'contact',
                'customers': 'customer',
                'deals': 'deal',
                'leads': 'lead',
                'tickets': 'ticket',
                'campaigns': 'campaign',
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
        return rolePermissions.some(p => p.slug === slug)
    }, [rolePermissions])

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

    const formatResourceName = (resource: string) => {
        const specialNames: Record<string, string> = {
            'contact': 'Contacts',
            'customer': 'Customers',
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

    const sortedResources = useMemo(() => {
        return Object.keys(permissionMatrix).sort((a, b) =>
            formatResourceName(a).localeCompare(formatResourceName(b))
        )
    }, [permissionMatrix])

    const handlePermissionToggle = async (slug: string, currentlyHas: boolean) => {
        if (!selectedRole) return

        if (currentUser?.role === selectedRole.name) {
            toast.error("You cannot modify your own role permissions")
            return
        }

        const scrollPosition = scrollContainerRef.current?.scrollTop || 0

        // Mapping for Global to Own permissions
        const globalToOwnMapping: Record<string, string> = {
            'view_all_deals': 'view_deals',
            'edit_all_deals': 'edit_deal',
            'manage_all_deals': 'move_own_deals',
            'delete_all_deals': 'delete_deal',
            'assign_all_deals': 'assign_deal'
        }

        // Simple UUID generator
        const generateId = () => {
            return Date.now().toString(36) + Math.random().toString(36).substring(2)
        }

        // List of slugs that will be updated
        const targetSlugs = [slug]

        // If granting a Global permission, also grant the Own one
        const ownSlug = globalToOwnMapping[slug]
        if (!currentlyHas && ownSlug && !rolePermissions.some(p => p.slug === ownSlug)) {
            targetSlugs.push(ownSlug)
        }

        // Optimistically update UI
        if (currentlyHas) {
            setRolePermissions(prev => prev.filter(p => p.slug !== slug))
        } else {
            const newPerms = targetSlugs.map(s => ({
                id: generateId(),
                slug: s,
                description: allPermissions.find(p => p.slug === s)?.description || ''
            }))
            setRolePermissions(prev => {
                const unique = [...prev]
                newPerms.forEach(np => {
                    if (!unique.some(p => p.slug === np.slug)) {
                        unique.push(np)
                    }
                })
                return unique
            })
        }

        // Show feedback
        if (currentlyHas) {
            toast.error("Permission revoked")
        } else {
            toast.success(targetSlugs.length > 1 ? `Granted ${targetSlugs.length} permissions` : "Permission granted")
        }

        try {
            const { rolesApi } = await import("@/lib/api/roles")

            if (currentlyHas) {
                await rolesApi.revokePermission(selectedRole.id, slug)
            } else {
                // Assign all target slugs
                for (const targetSlug of targetSlugs) {
                    await rolesApi.assignPermission(selectedRole.id, targetSlug)
                }
            }

            setTimeout(() => {
                if (scrollContainerRef.current) {
                    scrollContainerRef.current.scrollTop = scrollPosition
                }
            }, 0)
        } catch (error: any) {
            // Revert on error
            if (currentlyHas) {
                const newPerm = {
                    id: generateId(),
                    slug,
                    description: allPermissions.find(p => p.slug === slug)?.description || ''
                }
                setRolePermissions(prev => [...prev, newPerm])
            } else {
                setRolePermissions(prev => prev.filter(p => !targetSlugs.includes(p.slug)))
            }

            toast.error(error.message || "Failed to update permission")
            console.error("Permission toggle error:", error)
        }
    }

    const handleUpdateRole = async () => {
        if (!selectedRole) return

        if (!editedName.trim()) {
            toast.error("Role name is required")
            return
        }

        try {
            const { rolesApi } = await import("@/lib/api/roles")
            await rolesApi.update(selectedRole.id, {
                name: editedName.trim(),
                description: editedDescription.trim() || undefined
            })

            toast.success("Role updated successfully")
            setIsEditing(false)
            await loadRoles()
        } catch (error: any) {
            toast.error(error.message || "Failed to update role")
        }
    }

    const handleDeleteRole = async () => {
        if (!selectedRole) return

        if (!confirm(`Are you sure you want to delete the role "${selectedRole.name}"? This action cannot be undone.`)) {
            return
        }

        try {
            const { rolesApi } = await import("@/lib/api/roles")
            await rolesApi.delete(selectedRole.id)

            toast.success("Role deleted successfully")
            setSelectedRole(null)
            await loadRoles()
        } catch (error: any) {
            toast.error(error.message || "Failed to delete role")
        }
    }

    const filteredRoles = useMemo(() => {
        if (!searchQuery.trim()) return roles

        const query = searchQuery.toLowerCase()
        return roles.filter(role =>
            role.name.toLowerCase().includes(query) ||
            (role.description && role.description.toLowerCase().includes(query))
        )
    }, [roles, searchQuery])

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen bg-background">
                <div className="text-muted-foreground">Loading roles...</div>
            </div>
        )
    }

    return (
        <div className="flex h-full bg-background text-foreground">
            {/* Left Panel - Roles List */}
            <div className="w-80 flex-shrink-0 bg-card border-r border-border flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b border-border">
                    <div className="flex items-center justify-between mb-4">
                        <h1 className="text-xl font-bold text-foreground">Roles</h1>
                        <button
                            onClick={() => setIsCreateDialogOpen(true)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-xs"
                        >
                            <Plus size={16} />
                            Create Role
                        </button>
                    </div>

                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="Search roles..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-border bg-background text-foreground placeholder:text-muted-foreground rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                </div>

                {/* Roles List */}
                <div className="flex-1 overflow-y-auto">
                    {filteredRoles.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm">
                            {searchQuery ? "No roles found" : "No roles yet. Create one to get started."}
                        </div>
                    ) : (
                        <div className="p-2 space-y-1">
                            {filteredRoles.map((role) => (
                                <button
                                    key={role.id}
                                    onClick={() => {
                                        setSelectedRole(role)
                                        setIsEditing(false)
                                        setActiveTab("permissions")
                                    }}
                                    className={cn(
                                        "w-full p-3 rounded-lg text-left transition-colors",
                                        selectedRole?.id === role.id
                                            ? "bg-primary/10 border-2 border-primary"
                                            : "bg-card border border-border hover:bg-muted/50"
                                    )}
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <Shield size={16} className="text-primary flex-shrink-0 mt-0.5" />
                                            <span className="font-medium text-foreground">{role.name}</span>
                                        </div>
                                    </div>

                                    {role.description && (
                                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{role.description}</p>
                                    )}

                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <Users size={12} />
                                            {role.user_count} {role.user_count === 1 ? 'user' : 'users'}
                                        </span>
                                        <span>•</span>
                                        <span>
                                            {selectedRole?.id === role.id ? rolePermissions.length : role.permission_count} permissions
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Right Panel - Role Details */}
            <div className="flex-1 flex flex-col bg-background">
                {selectedRole ? (
                    <>
                        {/* Role Header */}
                        <div className="bg-card border-b border-border p-6">
                            {isEditing ? (
                                <div className="space-y-3">
                                    <input
                                        type="text"
                                        value={editedName}
                                        onChange={(e) => setEditedName(e.target.value)}
                                        className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-lg text-xl font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                                    />
                                    <textarea
                                        value={editedDescription}
                                        onChange={(e) => setEditedDescription(e.target.value)}
                                        placeholder="Role description..."
                                        rows={2}
                                        className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleUpdateRole}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground text-sm rounded-lg hover:bg-primary/90 transition-colors"
                                        >
                                            <Save size={14} />
                                            Save Changes
                                        </button>
                                        <button
                                            onClick={() => {
                                                setIsEditing(false)
                                                setEditedName(selectedRole.name)
                                                setEditedDescription(selectedRole.description || "")
                                            }}
                                            className="flex items-center gap-2 px-3 py-1.5 border border-border text-foreground text-sm rounded-lg hover:bg-muted transition-colors"
                                        >
                                            <X size={14} />
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h2 className="text-2xl font-bold text-foreground mb-1">{selectedRole.name}</h2>
                                            {selectedRole.description && (
                                                <p className="text-muted-foreground">{selectedRole.description}</p>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => {
                                                    setIsEditing(true)
                                                    setEditedName(selectedRole.name)
                                                    setEditedDescription(selectedRole.description || "")
                                                }}
                                                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                                                title="Edit role"
                                            >
                                                <Edit2 size={18} />
                                            </button>
                                            <button
                                                onClick={handleDeleteRole}
                                                className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                                title="Delete role"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <Users size={16} />
                                            {selectedRole.user_count} {selectedRole.user_count === 1 ? 'user' : 'users'}
                                        </span>
                                        <span>•</span>
                                        <span>{rolePermissions.length} permissions assigned</span>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Tabs */}
                        <div className="bg-card border-b border-border px-6">
                            <div className="flex gap-6">
                                <button
                                    onClick={() => setActiveTab("permissions")}
                                    className={cn(
                                        "py-3 px-1 border-b-2 font-medium text-sm transition-colors",
                                        activeTab === "permissions"
                                            ? "border-primary text-primary"
                                            : "border-transparent text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    Permissions
                                </button>
                                <button
                                    onClick={() => {
                                        setActiveTab("users")
                                        loadRoleUsers(selectedRole.id)
                                    }}
                                    className={cn(
                                        "py-3 px-1 border-b-2 font-medium text-sm transition-colors",
                                        activeTab === "users"
                                            ? "border-primary text-primary"
                                            : "border-transparent text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    Users ({selectedRole.user_count})
                                </button>
                            </div>
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-hidden">
                            {activeTab === "permissions" && (
                                <div ref={scrollContainerRef} className="h-full overflow-auto p-6">
                                    <div className="bg-card rounded-lg border border-border overflow-x-auto shadow-xs">
                                        <table className="w-full">
                                            <thead className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white sticky top-0 z-10">
                                                <tr>
                                                    <th className="px-4 py-3 text-left text-sm font-semibold sticky left-0 bg-gradient-to-r from-blue-600 to-indigo-600 z-20">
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
                                                            "border-b border-border hover:bg-muted/40 transition-colors",
                                                            idx % 2 === 0 ? "bg-card" : "bg-muted/20"
                                                        )}
                                                    >
                                                        <td className="px-4 py-3 font-medium text-foreground sticky left-0 bg-inherit z-10">
                                                            {formatResourceName(resource)}
                                                        </td>
                                                        {operations.map(op => {
                                                            const permSlug = permissionMatrix[resource]?.[op.key]
                                                            const hasPerm = permSlug ? hasPermission(permSlug) : false

                                                            return (
                                                                <td key={op.key} className="px-3 py-3 text-center">
                                                                    {permSlug ? (
                                                                        <input
                                                                            key={`${permSlug}-${hasPerm}`}
                                                                            type="checkbox"
                                                                            checked={hasPerm}
                                                                            onChange={() => handlePermissionToggle(permSlug, hasPerm)}
                                                                            disabled={currentUser?.role === selectedRole.name}
                                                                            className={cn(
                                                                                "w-4 h-4 border-border rounded focus:ring-primary cursor-pointer accent-primary",
                                                                                currentUser?.role === selectedRole.name && "opacity-50 cursor-not-allowed"
                                                                            )}
                                                                            title={currentUser?.role === selectedRole.name ? "You cannot modify your own role permissions" : ""}
                                                                        />
                                                                    ) : (
                                                                        <span className="text-muted-foreground/40">—</span>
                                                                    )}
                                                                </td>
                                                            )
                                                        })}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {activeTab === "users" && (
                                <div className="h-full overflow-auto p-6">
                                    {roleUsers.length === 0 ? (
                                        <div className="text-center py-12 text-muted-foreground">
                                            No users assigned to this role yet
                                        </div>
                                    ) : (
                                        <div className="bg-card rounded-lg border border-border overflow-hidden shadow-xs">
                                            <table className="w-full">
                                                <thead className="bg-muted/40 border-b border-border">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">User</th>
                                                        <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Email</th>
                                                        <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Status</th>
                                                        <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Joined</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-border">
                                                    {roleUsers.map((user) => (
                                                        <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                                                            <td className="px-4 py-3">
                                                                <div className="font-medium text-foreground">
                                                                    {user.first_name && user.last_name
                                                                        ? `${user.first_name} ${user.last_name}`
                                                                        : user.email.split('@')[0]}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
                                                            <td className="px-4 py-3">
                                                                <span className={cn(
                                                                    "px-2 py-1 rounded-full text-xs font-medium",
                                                                    user.is_active
                                                                        ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                                                                        : "bg-muted text-muted-foreground"
                                                                )}>
                                                                    {user.is_active ? "Active" : "Inactive"}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3 text-muted-foreground text-sm">
                                                                {new Date(user.created_at).toLocaleDateString()}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-muted-foreground">
                        <div className="text-center">
                            <Shield size={48} className="mx-auto mb-4 text-muted-foreground/40" />
                            <p>Select a role to view details</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Create Role Dialog */}
            <CreateRoleDialog
                isOpen={isCreateDialogOpen}
                onClose={() => setIsCreateDialogOpen(false)}
                onSuccess={() => {
                    loadRoles()
                }}
            />
        </div>
    )
}
