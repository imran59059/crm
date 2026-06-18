"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/lib/store/auth-store"
import { Loader2 } from "lucide-react"

interface ProtectedRouteProps {
    children: React.ReactNode
}

function isTokenExpired(token: string | null): boolean {
    if (!token) return true
    try {
        const [, payloadB64] = token.split(".")
        if (!payloadB64) return true
        const decodedPayload = JSON.parse(
            atob(payloadB64.replace(/-/g, "+").replace(/_/g, "/"))
        )
        if (decodedPayload.exp) {
            return decodedPayload.exp * 1000 < Date.now()
        }
        return false
    } catch (e) {
        return true
    }
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
    const router = useRouter()
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
    const token = useAuthStore((state) => state.token)
    const logout = useAuthStore((state) => state.logout)
    const isLoading = useAuthStore((state) => state.isLoading)
    const [isHydrated, setIsHydrated] = useState(false)

    // Wait for Zustand store to hydrate from localStorage
    useEffect(() => {
        setIsHydrated(true)
    }, [])

    useEffect(() => {
        if (isHydrated) {
            // Check if token is expired
            if (isAuthenticated && token) {
                if (isTokenExpired(token)) {
                    logout()
                    router.push("/login")
                    return
                }
            }

            // Only redirect after hydration is complete
            if (!isLoading && !isAuthenticated) {
                router.push("/login")
            }
        }
    }, [isAuthenticated, isLoading, isHydrated, token, logout, router])

    // Show loading while hydrating or checking auth
    if (!isHydrated || isLoading || !isAuthenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return <>{children}</>
}
