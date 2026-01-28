"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { Sidebar } from "@/components/sidebar"
import { MobileSidebar } from "@/components/mobile-sidebar"
import { Header } from "@/components/header"
import { HomeDashboard } from "@/components/home-dashboard"
import { KanbanBoard } from "@/components/kanban-board"
import { ContactsView } from "@/components/contacts-view"
import { CompaniesView } from "@/components/companies-view"
import { LeadsView } from "@/components/leads-view"
import { TasksView } from "@/components/tasks-view"
import { UsersManagementView } from "@/components/admin/users-management-view"
import { RolesManagementView } from "@/components/admin/roles-management-view"
import { PipelinesView } from "@/components/pipelines-view"
import { PublicApisView } from "@/components/admin/public-apis-view"
import { ScoringRulesView } from "@/components/admin/scoring-rules-view"
import { LeadStatusesView } from "@/components/admin/lead-statuses-view"
import { LeadSourceReport } from "@/components/lead-source-report"

export default function DashboardPage() {
    const [activeView, setActiveView] = useState("home")
    const [isCollapsed, setIsCollapsed] = useState(false)
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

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
            <div className="flex h-screen bg-background">
                <Sidebar activeView={activeView} setActiveView={setActiveView} isCollapsed={isCollapsed} />
                <MobileSidebar
                    activeView={activeView}
                    setActiveView={setActiveView}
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
                    <main className="flex-1 overflow-auto">
                        {activeView === "home" && <HomeDashboard />}
                        {activeView === "leads" && <LeadsView />}
                        {activeView === "deals" && <KanbanBoard />}
                        {activeView === "contacts" && <ContactsView />}
                        {activeView === "companies" && <CompaniesView />}
                        {activeView === "tasks" && <TasksView />}
                        {activeView === "pipelines" && <PipelinesView />}
                        {activeView === "users" && <UsersManagementView />}
                        {activeView === "roles" && <RolesManagementView />}
                        {activeView === "public-apis" && <PublicApisView />}
                        {activeView === "scoring-rules" && <ScoringRulesView />}
                        {activeView === "lead-statuses" && <LeadStatusesView />}
                        {activeView === "lead-source-performance" && <LeadSourceReport />}
                    </main>
                </div>
            </div>
        </ProtectedRoute>
    )
}
