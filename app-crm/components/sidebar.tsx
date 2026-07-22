"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { Home, Users, Settings, Zap, Send, BarChart3, MessageSquare, ShoppingBag, ChevronDown, LogOut, Shield, Building2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/lib/store/auth-store"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import Image from "next/image"

interface SidebarProps {
  activeView: string
  setActiveView: (view: string) => void
  isCollapsed: boolean
}

export function Sidebar({ activeView, setActiveView, isCollapsed }: SidebarProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    leadGen: true,
    crm: true,
  })
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)

  const toggleMenu = (menu: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [menu]: !prev[menu],
    }))
  }

  const handleLeadGenClick = () => {
    setExpandedMenus((prev) => ({
      ...prev,
      leadGen: !prev.leadGen,
      crm: true,
    }))
  }

  const handleNavClick = (view: string) => {
    if (view === "home") {
      router.push("/dashboard")
    } else {
      router.push(`/${view}`)
    }
  }

  const handleLogout = () => {
    queryClient.clear()
    logout()
    router.push("/login")
  }

  // Permission checks for menu visibility (strict - requires view permission)
  const canViewDashboard = hasAnyPermission(["view_deals", "view_contacts", "view_customers"]) // Dashboard if can view any data
  const canViewContacts = hasPermission("view_contacts")
  const canViewCustomers = hasPermission("view_customers")
  const canViewDeals = hasPermission("view_deals")
  const canViewLeads = hasPermission("view_leads")
  const canViewTasks = hasPermission("view_tasks")
  const canViewCampaigns = hasPermission("view_campaigns")
  const canViewTickets = hasPermission("view_tickets")
  const canManageUsers = hasPermission("manage_users")
  const canManageRoles = hasPermission("manage_roles")
  const canViewAuditLogs = hasPermission("view_audit_logs")
  const canViewStages = hasPermission("view_stages") // View stages permission
  const canViewReports = hasPermission("view_reports")

  const isAdmin = user?.role === "Admin" || user?.role === "super_admin"
  const isPlatformAdmin = user?.is_platform_admin || false

  // Show CRM menu if user has any CRM view permissions
  const showCrmMenu = canViewContacts || canViewCustomers || canViewDeals || canViewLeads || isAdmin

  // Show Marketing menu if user has marketing permissions
  const showMarketingMenu = canViewCampaigns || isAdmin

  const getUserInitials = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase()
    }
    if (user?.first_name) {
      return user.first_name[0].toUpperCase()
    }
    if (!user?.email) return "U"
    return user.email.charAt(0).toUpperCase()
  }

  return (
    <div className={cn(
      "hidden md:flex bg-sidebar border-r border-sidebar-border flex-col transition-all duration-300",
      isCollapsed ? "w-16" : "w-64"
    )}>
      {/* Logo */}
      <div className="py-6 px-2 h-16 flex items-center">
        <div className="flex items-center gap-2">
          <div className={cn("w-12 h-12 rounded-lg flex-shrink-0", isCollapsed ? "w-10 h-10" : "w-8 h-8")}>
            <Image
              src="/images/android-chrome-192x192.png"
              alt="Logo"
              width={64}
              height={64}
              className="rounded-lg"
            />
          </div>

          {!isCollapsed && (
            <div className="flex flex-col overflow-hidden">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="font-bold text-lg truncate">
                    {user?.tenant_name ? (user.tenant_name.length > 20 ? `${user.tenant_name.substring(0, 20)}...` : user.tenant_name) : "CRM"}
                  </span>
                </TooltipTrigger>

                <TooltipContent>
                  {user?.tenant_name}
                </TooltipContent>
              </Tooltip>
              <span className="text-xs text-muted-foreground truncate" title={user?.first_name ? `${user.first_name} ${user.last_name || ""}` : "User"}>
                {user?.first_name
                  ? (`${user.first_name} ${user.last_name || ""}`.length > 20
                    ? `${`${user.first_name} ${user.last_name || ""}`.substring(0, 20)}...`
                    : `${user.first_name} ${user.last_name || ""}`)
                  : "User"}{" "}
                <span className="opacity-75">({user?.role})</span>
              </span>
            </div>
          )}
        </div>
      </div>


      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2">
        {/* Home */}
        {canViewDashboard && (
          <button
            onClick={() => handleNavClick("home")}
            className={cn(
              "w-full px-4 py-3 flex items-center gap-3 text-sm font-medium transition-colors rounded-md",
              activeView === "home"
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50",
              isCollapsed && "justify-center px-0"
            )}
            title={isCollapsed ? "Home" : ""}
          >
            <Home size={18} />
            {!isCollapsed && "Home"}
          </button>
        )}

        {/* Lead Generation Menu */}
        {showCrmMenu && (
          <div className="px-2 mt-2">
            <button
              onClick={handleLeadGenClick}
              className={cn(
                "w-full px-2 py-3 flex items-center justify-between text-sm font-medium transition-colors rounded-md",
                "text-sidebar-foreground hover:bg-sidebar-accent/30",
                isCollapsed && "justify-center px-0"
              )}
              title={isCollapsed ? "Lead Generation" : ""}
            >
              <div className="flex items-center gap-3">
                <Building2 size={18} />
                {!isCollapsed && "Lead Generation"}
              </div>
              {!isCollapsed && <ChevronDown size={16} className={cn("transition-transform", expandedMenus.leadGen && "rotate-180")} />}
            </button>

            {expandedMenus.leadGen && !isCollapsed && (
              <div className="ml-2 space-y-1 mt-1">
                {canViewLeads && (
                  <MenuItemSub label="Company Data" active={activeView === "lead-generation/company-data"} onClick={() => handleNavClick("lead-generation/company-data")} />
                )}
                {canViewLeads && (
                  <MenuItemSub label="Person Data" active={activeView === "lead-generation/person-data"} onClick={() => handleNavClick("lead-generation/person-data")} />
                )}
              </div>
            )}
          </div>
        )}

        {/* CRM Menu */}
        {showCrmMenu && (
          <div className="px-2 mt-2">
            <button
              onClick={() => toggleMenu("crm")}
              className={cn(
                "w-full px-2 py-3 flex items-center justify-between text-sm font-medium transition-colors rounded-md",
                "text-sidebar-foreground hover:bg-sidebar-accent/30",
                isCollapsed && "justify-center px-0"
              )}
              title={isCollapsed ? "CRM" : ""}
            >
              <div className="flex items-center gap-3">
                <Users size={18} />
                {!isCollapsed && "CRM"}
              </div>
              {!isCollapsed && <ChevronDown size={16} className={cn("transition-transform", expandedMenus.crm && "rotate-180")} />}
            </button>

            {expandedMenus.crm && !isCollapsed && (
              <div className="ml-2 space-y-1 mt-1">
                {canViewLeads && (
                  <MenuItemSub label="Leads" active={activeView === "leads"} onClick={() => handleNavClick("leads")} />
                )}
                {canViewContacts && (
                  <MenuItemSub
                    label="Contacts"
                    active={activeView === "contacts"}
                    onClick={() => handleNavClick("contacts")}
                  />
                )}
                {canViewCustomers && (
                  <MenuItemSub
                    label="Customers"
                    active={activeView === "customers"}
                    onClick={() => handleNavClick("customers")}
                  />
                )}
                {canViewDeals && (
                  <MenuItemSub label="Deals" active={activeView === "deals"} onClick={() => handleNavClick("deals")} />
                )}
                {canViewTasks && (
                  <MenuItemSub label="Tasks" active={activeView === "tasks"} onClick={() => handleNavClick("tasks")} />
                )}
              </div>
            )}
          </div>
        )}

        {/* Marketing Menu */}
        {showMarketingMenu && (
          <div className="px-2 mt-4">
            <button
              onClick={() => toggleMenu("marketing")}
              className={cn(
                "w-full px-2 py-3 flex items-center justify-between text-sm font-medium transition-colors rounded-md",
                "text-sidebar-foreground hover:bg-sidebar-accent/30",
                isCollapsed && "justify-center px-0"
              )}
              title={isCollapsed ? "Marketing" : ""}
            >
              <div className="flex items-center gap-3">
                <Send size={18} />
                {!isCollapsed && "Marketing"}
              </div>
              {!isCollapsed && <ChevronDown size={16} className={cn("transition-transform", expandedMenus.marketing && "rotate-180")} />}
            </button>

            {expandedMenus.marketing && !isCollapsed && (
              <div className="ml-2 space-y-1 mt-1">
                <MenuItemSub
                  label="SMTP Settings"
                  active={activeView === "smtp"}
                  onClick={() => handleNavClick("smtp")}
                />
                <MenuItemSub
                  label="Email Sequences"
                  active={activeView === "email-sequences"}
                  onClick={() => handleNavClick("email-sequences")}
                />
                <MenuItemSub
                  label="Campaigns"
                  active={activeView === "campaigns"}
                  onClick={() => handleNavClick("campaigns")}
                />
                {/* Future marketing modules can go here */}
              </div>
            )}
          </div>
        )}

        {/* Workflows */}
        {/* {(hasPermission("manage_workflows") || isAdmin) && (
          <button
            onClick={() => handleNavClick("workflows")}
            className={cn(
              "w-full px-4 py-3 flex items-center gap-3 text-sm font-medium transition-colors",
              activeView === "workflows"
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50",
              isCollapsed && "justify-center px-0"
            )}
            title={isCollapsed ? "Workflows" : ""}
          >
            <Zap size={18} />
            {!isCollapsed && "Workflows"}
          </button>
        )} */}

        {/* Tickets */}
        {canViewTickets && (
          <button
            onClick={() => handleNavClick("tickets")}
            className={cn(
              "w-full px-4 py-3 flex items-center gap-3 text-sm font-medium transition-colors rounded-md",
              activeView === "tickets"
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50",
              isCollapsed && "justify-center px-0"
            )}
            title={isCollapsed ? "Tickets" : ""}
          >
            <MessageSquare size={18} />
            {!isCollapsed && "Tickets"}
          </button>
        )}

        {/* Reports */}
        {(canViewReports || isAdmin) && (
          <div className="px-2 mt-2">
            <button
              onClick={() => toggleMenu("reports")}
              className={cn(
                "w-full px-2 py-3 flex items-center justify-between text-sm font-medium transition-colors rounded-md",
                "text-sidebar-foreground hover:bg-sidebar-accent/30",
                isCollapsed && "justify-center px-0"
              )}
              title={isCollapsed ? "Reports" : ""}
            >
              <div className="flex items-center gap-3">
                <BarChart3 size={18} />
                {!isCollapsed && "Reports"}
              </div>
              {!isCollapsed && <ChevronDown size={16} className={cn("transition-transform", expandedMenus.reports && "rotate-180")} />}
            </button>

            {expandedMenus.reports && !isCollapsed && (
              <div className="ml-2 space-y-1 mt-1">
                <MenuItemSub label="Lead Source Performance" active={activeView === "lead-source-performance"} onClick={() => handleNavClick("lead-source-performance")} />
                <MenuItemSub label="Lead Funnel Tracking" active={activeView === "lead-funnel-tracking"} onClick={() => handleNavClick("lead-funnel-tracking")} />
                <MenuItemSub label="Conversion Ratio" active={activeView === "lead-conversion-ratio"} onClick={() => handleNavClick("lead-conversion-ratio")} />
                <MenuItemSub label="Lead Aging" active={activeView === "lead-aging"} onClick={() => handleNavClick("lead-aging")} />
                <MenuItemSub label="Operational Dashboard" active={activeView === "operational-dashboard"} onClick={() => handleNavClick("operational-dashboard")} />
                <MenuItemSub label="MQL / SQL Qualification" active={activeView === "mql-sql-qualification"} onClick={() => handleNavClick("mql-sql-qualification")} />
                <MenuItemSub label="Team / Agent Performance" active={activeView === "team-agent-performance"} onClick={() => handleNavClick("team-agent-performance")} />
                <MenuItemSub label="Audit Logs" active={activeView === "audit-logs"} onClick={() => handleNavClick("audit-logs")} />
                <MenuItemSub label="Revenue Tracking" active={activeView === "revenue-tracking"} onClick={() => handleNavClick("revenue-tracking")} />
                <MenuItemSub label="Customer Portfolio" active={activeView === "customer-portfolio"} onClick={() => handleNavClick("customer-portfolio")} />
                <MenuItemSub label="Customer Aging" active={activeView === "customer-aging"} onClick={() => handleNavClick("customer-aging")} />
                <MenuItemSub label="Deal Funnel Tracking" active={activeView === "deal-funnel-tracking"} onClick={() => handleNavClick("deal-funnel-tracking")} />
              </div>
            )}
          </div>
        )}

        {/* Admin Section */}
        {(canManageUsers || canManageRoles || canViewAuditLogs) && (
          <div className="px-2 mt-4">
            <button
              onClick={() => toggleMenu("admin")}
              className={cn(
                "w-full px-2 py-3 flex items-center justify-between text-sm font-medium transition-colors rounded-md",
                "text-sidebar-foreground hover:bg-sidebar-accent/30",
                isCollapsed && "justify-center px-0"
              )}
              title={isCollapsed ? "Admin" : ""}
            >
              <div className="flex items-center gap-3">
                <Shield size={18} />
                {!isCollapsed && "Admin"}
              </div>
              {!isCollapsed && <ChevronDown size={16} className={cn("transition-transform", expandedMenus.admin && "rotate-180")} />}
            </button>

            {expandedMenus.admin && !isCollapsed && (
              <div className="ml-2 space-y-1 mt-1">
                {canManageUsers && (
                  <MenuItemSub
                    label="Users"
                    active={activeView === "users"}
                    onClick={() => handleNavClick("users")}
                  />
                )}
                {canManageRoles && (
                  <MenuItemSub
                    label="Roles"
                    active={activeView === "roles"}
                    onClick={() => handleNavClick("roles")}
                  />
                )}
                {/* {canViewAuditLogs && (
                  <MenuItemSub
                    label="Audit Logs"
                    active={activeView === "audit"}
                    onClick={() => handleNavClick("audit")}
                  />
                )} */}
                {canViewAuditLogs && (
                  <MenuItemSub
                    label="Public APIs"
                    active={activeView === "public-apis"}
                    onClick={() => handleNavClick("public-apis")}
                  />
                )}
                {canManageUsers && (
                  <MenuItemSub
                    label="ICP Rules"
                    active={activeView === "scoring-rules"}
                    onClick={() => handleNavClick("scoring-rules")}
                  />
                )}
                {canManageUsers && (
                  <MenuItemSub
                    label="Lead Pipeline"
                    active={activeView === "lead-statuses"}
                    onClick={() => handleNavClick("lead-statuses")}
                  />
                )}
                {isPlatformAdmin && (
                  <MenuItemSub
                    label="Credit Settings"
                    active={activeView === "credit-settings"}
                    onClick={() => handleNavClick("credit-settings")}
                  />
                )}
                {canViewStages && (
                  <MenuItemSub label="Deal Pipeline" active={activeView === "pipelines"} onClick={() => handleNavClick("pipelines")} />
                )}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* User Profile & Settings */}
      <div className={cn("p-4 border-t border-sidebar-border space-y-2", isCollapsed && "p-2")}>
        {/* <button
          onClick={() => handleNavClick("settings")}
          className={cn(
            "w-full px-4 py-3 flex items-center gap-3 text-sm font-medium transition-colors rounded-md",
            activeView === "settings"
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50",
            isCollapsed && "justify-center px-0"
          )}
          title={isCollapsed ? "Settings" : ""}
        >
          <Settings size={18} />
          {!isCollapsed && "Settings"}
        </button> */}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className={cn(
              "w-full justify-start gap-3 px-4 py-6",
              isCollapsed && "justify-center px-0"
            )}>
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-gradient-to-br from-primary/80 to-primary text-primary-foreground">
                  {getUserInitials()}
                </AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="flex flex-col items-start text-sm">
                  <span className="font-medium">{user?.email}</span>
                  <span className="text-xs text-muted-foreground">{user?.role}</span>
                </div>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {/* <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator /> */}
            <DropdownMenuItem onClick={handleLogout} className="text-destructive cursor-pointer">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

interface MenuItemSubProps {
  label: string
  active: boolean
  onClick: () => void
}

function MenuItemSub({ label, active, onClick }: MenuItemSubProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full px-3 py-2 text-sm font-medium text-left transition-colors rounded-md",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent/50",
      )}
    >
      {label}
    </button>
  )
}
