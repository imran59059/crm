"use client"

import { Search, Plus, Settings, PanelLeftClose, PanelLeftOpen, Menu } from "lucide-react"

interface HeaderProps {
  currentView: string
  isCollapsed: boolean
  onToggle: () => void
  isMobileMenuOpen: boolean
  onMobileMenuToggle: () => void
}

export function Header({ currentView, isCollapsed, onToggle, isMobileMenuOpen, onMobileMenuToggle }: HeaderProps) {
  const getTitle = () => {
    const titles: Record<string, string> = {
      deals: "Deals",
      leads: "Leads",
      pipelines: "Pipelines",
      contacts: "Contacts",
      companies: "Companies",
      tasks: "Tasks",
      home: "Dashboard",
      users: "Users",
      roles: "Roles",
      "public-apis": "Public APIs",
      "scoring-rules": "Scoring Rules",
      "lead-statuses": "Lead Statuses",
      "lead-source-performance": "Lead Source Performance",
      "lead-funnel-tracking": "Lead Funnel Tracking",
      "lead-conversion-ratio": "Conversion Ratio",
      "lead-aging": "Lead Aging",
      "operational-dashboard": "Operational Dashboard",
      "mql-sql-qualification": "MQL / SQL Qualification",
      "team-agent-performance": "Team / Agent Performance",
      "audit-logs": "Audit Logs",
      "revenue-tracking": "Revenue Tracking",
      "company-portfolio": "Company Portfolio",
      "company-aging": "Company Aging",
      "deal-funnel-tracking": "Deal Funnel Tracking",
      "settings": "Settings",
      "marketing": "Marketing",
      "email-sequences": "Email Sequences",
      "campaigns": "Campaigns",
      // "workflows": "Workflows",
      "tickets": "Tickets",
      "audit": "Audit Logs",
      "report-deals": "Deal Reports",
      "report-tasks": "Task Reports",
      "report-sales": "Sales Performance"
    }
    return titles[currentView] || "CRM"
  }

  return (
    <header className="border-b border-border bg-card h-16 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        {/* Mobile Menu Button */}
        <button
          onClick={onMobileMenuToggle}
          className="md:hidden p-2 hover:bg-muted rounded-lg transition-colors"
          title="Menu"
        >
          <Menu size={20} className="text-muted-foreground" />
        </button>

        {/* Desktop Toggle Button */}
        <button
          onClick={onToggle}
          className="hidden md:block p-2 hover:bg-muted rounded-lg transition-colors"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <PanelLeftOpen size={20} className="text-muted-foreground" /> : <PanelLeftClose size={20} className="text-muted-foreground" />}
        </button>
        <h1 className="text-2xl font-bold text-foreground">{getTitle()}</h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:flex">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="Search..."
            className="pl-10 pr-4 py-2 bg-background border border-input rounded-lg text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Add Button */}
        {/* <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity">
          <Plus size={18} />
          <span className="hidden sm:inline">Add</span>
        </button> */}

        {/* Settings */}
        <button className="p-2 hover:bg-muted rounded-lg transition-colors">
          <Settings size={20} className="text-muted-foreground" />
        </button>
      </div>
    </header>
  )
}
