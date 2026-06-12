"use client"

import { useState } from "react"
import { X, Eye, EyeOff, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { Role } from "@/lib/types/users"

interface CreateUserDialogProps {
    open: boolean
    onClose: () => void
    onSuccess: () => void
    availableRoles: Role[]
}

export function CreateUserDialog({ open, onClose, onSuccess, availableRoles }: CreateUserDialogProps) {
    const [formData, setFormData] = useState({
        email: "",
        password: "",
        first_name: "",
        last_name: "",
        role_id: "",
    })
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errors, setErrors] = useState<Record<string, string>>({})

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
        // Clear error when user starts typing
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: "" }))
        }
    }

    const generatePassword = () => {
        const length = 12
        const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"
        let password = ""
        for (let i = 0; i < length; i++) {
            password += charset.charAt(Math.floor(Math.random() * charset.length))
        }
        setFormData(prev => ({ ...prev, password }))
        toast.success("Password generated")
    }

    const validate = () => {
        const newErrors: Record<string, string> = {}

        if (!formData.email.trim()) {
            newErrors.email = "Email is required"
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Invalid email format"
        }

        if (!formData.password.trim()) {
            newErrors.password = "Password is required"
        } else if (formData.password.length < 6) {
            newErrors.password = "Password must be at least 6 characters"
        }

        if (!formData.role_id) {
            newErrors.role_id = "Role is required"
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!validate()) {
            return
        }

        setIsSubmitting(true)
        try {
            const { usersApi } = await import("@/lib/api/users")
            await usersApi.create(formData)
            toast.success("User created successfully")
            onSuccess()
            handleClose()
        } catch (error: any) {
            console.error("Failed to create user:", error)
            toast.error(error?.message || "Failed to create user")
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleClose = () => {
        setFormData({
            email: "",
            password: "",
            first_name: "",
            last_name: "",
            role_id: "",
        })
        setErrors({})
        setShowPassword(false)
        onClose()
    }

    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs">
            <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-border">
                    <h2 className="text-xl font-bold text-foreground">Create New User</h2>
                    <button
                        onClick={handleClose}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        disabled={isSubmitting}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Email */}
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-muted-foreground mb-1">
                            Email <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => handleChange("email", e.target.value)}
                            className={cn(
                                "w-full px-3 py-2 border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500",
                                errors.email ? "border-red-500" : "border-border"
                            )}
                            placeholder="user@example.com"
                            disabled={isSubmitting}
                        />
                        {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
                    </div>

                    {/* First Name */}
                    <div>
                        <label htmlFor="first_name" className="block text-sm font-medium text-muted-foreground mb-1">
                            First Name
                        </label>
                        <input
                            id="first_name"
                            type="text"
                            value={formData.first_name}
                            onChange={(e) => handleChange("first_name", e.target.value)}
                            className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="John"
                            disabled={isSubmitting}
                        />
                    </div>

                    {/* Last Name */}
                    <div>
                        <label htmlFor="last_name" className="block text-sm font-medium text-muted-foreground mb-1">
                            Last Name
                        </label>
                        <input
                            id="last_name"
                            type="text"
                            value={formData.last_name}
                            onChange={(e) => handleChange("last_name", e.target.value)}
                            className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Doe"
                            disabled={isSubmitting}
                        />
                    </div>

                    {/* Password */}
                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-muted-foreground mb-1">
                            Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                value={formData.password}
                                onChange={(e) => handleChange("password", e.target.value)}
                                className={cn(
                                    "w-full px-3 py-2 pr-20 border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500",
                                    errors.password ? "border-red-500" : "border-border"
                                )}
                                placeholder="Enter password"
                                disabled={isSubmitting}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                disabled={isSubmitting}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
                        <button
                            type="button"
                            onClick={generatePassword}
                            className="mt-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
                            disabled={isSubmitting}
                        >
                            Generate Password
                        </button>
                    </div>

                    {/* Role */}
                    <div>
                        <label htmlFor="role_id" className="block text-sm font-medium text-muted-foreground mb-1">
                            Role <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="role_id"
                            value={formData.role_id}
                            onChange={(e) => handleChange("role_id", e.target.value)}
                            className={cn(
                                "w-full px-3 py-2 border bg-background text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500",
                                errors.role_id ? "border-red-500" : "border-border"
                            )}
                            disabled={isSubmitting}
                        >
                            <option value="">Select a role...</option>
                            {availableRoles.map((role) => (
                                <option key={role.id} value={role.id}>
                                    {role.name}
                                </option>
                            ))}
                        </select>
                        {errors.role_id && <p className="mt-1 text-xs text-red-500">{errors.role_id}</p>}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <Button
                            type="button"
                            onClick={handleClose}
                            variant="outline"
                            className="flex-1"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="flex-1"
                            disabled={isSubmitting}
                        >
                            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                            {isSubmitting ? "Creating..." : "Create User"}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}
