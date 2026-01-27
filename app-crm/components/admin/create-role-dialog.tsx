"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface CreateRoleDialogProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
}

export function CreateRoleDialog({ isOpen, onClose, onSuccess }: CreateRoleDialogProps) {
    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!name.trim()) {
            toast.error("Role name is required")
            return
        }

        setIsSubmitting(true)

        try {
            const { rolesApi } = await import("@/lib/api/roles")
            await rolesApi.create({
                name: name.trim(),
                description: description.trim() || undefined
            })

            toast.success("Role created successfully")
            setName("")
            setDescription("")
            onSuccess()
            onClose()
        } catch (error: any) {
            toast.error(error.message || "Failed to create role")
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b">
                    <h2 className="text-xl font-bold text-gray-900">Create New Role</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="role-name" className="block text-sm font-medium text-gray-700 mb-1">
                            Role Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="role-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., Support Agent, Marketing Manager"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            disabled={isSubmitting}
                            autoFocus
                        />
                    </div>

                    <div>
                        <label htmlFor="role-description" className="block text-sm font-medium text-gray-700 mb-1">
                            Description (Optional)
                        </label>
                        <textarea
                            id="role-description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief description of this role's responsibilities..."
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                            disabled={isSubmitting}
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={cn(
                                "flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors",
                                isSubmitting && "opacity-50 cursor-not-allowed"
                            )}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? "Creating..." : "Create Role"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
