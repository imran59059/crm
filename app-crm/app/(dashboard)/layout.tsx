"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { Sidebar } from "@/components/sidebar"
import { MobileSidebar } from "@/components/mobile-sidebar"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { GlobalLoader } from "@/components/shared/global-loader"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const pathname = usePathname()
    const [isCollapsed, setIsCollapsed] = useState(false)
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

    // Derive activeView from pathname
    // e.g., /dashboard -> home
    // e.g., /dashboard/leads -> leads
    const getActiveView = () => {
        const parts = pathname.split('/').filter(Boolean)
        if (parts.length === 0 || (parts.length === 1 && parts[0] === "dashboard")) return "home"
        // If it starts with /dashboard/, join the rest. Otherwise join all parts.
        const relevantParts = parts[0] === "dashboard" ? parts.slice(1) : parts
        return relevantParts.join('/')
    }

    const activeView = getActiveView()

    // Load collapsed state from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem("sidebar-collapsed")
        if (saved !== null) {
            setIsCollapsed(saved === "true")
        }
    }, [])

    // Save collapsed state to localStorage when it changes
    useEffect(() => {
        localStorage.setItem("sidebar-collapsed", String(isCollapsed))
    }, [isCollapsed])

    const toggleSidebar = () => {
        setIsCollapsed(!isCollapsed)
    }

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen)
    }

    return (
        <ProtectedRoute>
            <div className="flex h-screen bg-background text-foreground">
                <Sidebar
                    activeView={activeView}
                    setActiveView={() => { }} // No longer needed for state but kept for compatibility
                    isCollapsed={isCollapsed}
                />
                <MobileSidebar
                    activeView={activeView}
                    setActiveView={() => { }} // No longer needed for state but kept for compatibility
                    isOpen={isMobileMenuOpen}
                    onClose={() => setIsMobileMenuOpen(false)}
                />
                <div className="flex-1 flex flex-col overflow-hidden">
                    <Header
                        currentView={activeView}
                        isCollapsed={isCollapsed}
                        onToggle={toggleSidebar}
                        isMobileMenuOpen={isMobileMenuOpen}
                        onMobileMenuToggle={toggleMobileMenu}
                    />
                    <main className="flex-1 overflow-auto relative">
                        <GlobalLoader />
                        <div className="min-h-full flex flex-col">
                            <div className="flex-1">
                                {children}
                            </div>
                            {!pathname.includes('/lead-generation') && <Footer />}
                        </div>
                    </main>
                </div>
            </div>
        </ProtectedRoute>
    )
}
