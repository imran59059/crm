"use client"

import { useState } from "react"
import { X, ArrowLeft, ArrowRight, Mail, Phone, MapPin, Globe, Users, TrendingUp, Edit2, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

interface CompanyDetailsProps {
  company: any
  onClose: () => void
  companies: any[]
  currentIndex: number
  onNavigate: (index: number) => void
}

export function CompanyDetails({ company, onClose, companies, currentIndex, onNavigate }: CompanyDetailsProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [isEditing, setIsEditing] = useState(false)
  const [editedData, setEditedData] = useState(company)

  const handlePrevious = () => {
    if (currentIndex > 0) {
      onNavigate(currentIndex - 1)
    }
  }

  const handleNext = () => {
    if (currentIndex < companies.length - 1) {
      onNavigate(currentIndex + 1)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-stretch justify-end animate-in fade-in duration-300 backdrop-blur-[2px]">
      <div className="w-full md:ml-auto md:max-w-3xl lg:max-w-4xl bg-background flex flex-col h-[90vh] md:h-full overflow-hidden rounded-t-[2.5rem] md:rounded-none animate-in slide-in-from-bottom md:slide-in-from-right duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-2xl relative">
        {/* Header */}
        <div className="border-b border-border p-4 flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3 flex-1">
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-foreground">{company.name}</h2>
              <p className="text-xs text-muted-foreground">{company.industry}</p>
            </div>
            <div className="text-xs text-muted-foreground">
              {currentIndex + 1} of {companies.length}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="p-1 hover:bg-muted rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex === companies.length - 1}
              className="p-1 hover:bg-muted rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowRight size={18} />
            </button>
            <button onClick={onClose} className="p-1 hover:bg-muted rounded transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-border flex gap-6 px-6 bg-background">
          <button
            onClick={() => setActiveTab("overview")}
            className={cn(
              "py-3 text-sm font-medium border-b-2 transition-colors",
              activeTab === "overview"
                ? "text-blue-600 border-blue-600"
                : "text-muted-foreground border-transparent hover:text-foreground",
            )}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("contacts")}
            className={cn(
              "py-3 text-sm font-medium border-b-2 transition-colors",
              activeTab === "contacts"
                ? "text-blue-600 border-blue-600"
                : "text-muted-foreground border-transparent hover:text-foreground",
            )}
          >
            Contacts
          </button>
          <button
            onClick={() => setActiveTab("deals")}
            className={cn(
              "py-3 text-sm font-medium border-b-2 transition-colors",
              activeTab === "deals"
                ? "text-blue-600 border-blue-600"
                : "text-muted-foreground border-transparent hover:text-foreground",
            )}
          >
            Deals
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {activeTab === "overview" && (
            <div className="p-6 space-y-6">
              {/* Company Information */}
              <div className="bg-muted/50 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Company Information</h3>
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="text-muted-foreground hover:text-foreground p-2 transition-colors"
                  >
                    <Edit2 size={18} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Company Name</p>
                    <p className="text-sm font-medium text-foreground mt-1">{editedData.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Industry</p>
                    <p className="text-sm font-medium text-foreground mt-1">{editedData.industry}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Website</p>
                    <a
                      href={`https://${editedData.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-blue-600 hover:underline mt-1 flex items-center gap-2"
                    >
                      <Globe size={14} />
                      {editedData.website}
                    </a>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Revenue</p>
                    <p className="text-sm font-medium text-foreground mt-1 flex items-center gap-2">
                      <TrendingUp size={14} className="text-green-600" />
                      {editedData.revenue}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Employees</p>
                    <p className="text-sm font-medium text-foreground mt-1 flex items-center gap-2">
                      <Users size={14} />
                      {editedData.employees}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Location</p>
                    <p className="text-sm font-medium text-foreground mt-1 flex items-center gap-2">
                      <MapPin size={14} />
                      {editedData.location}
                    </p>
                  </div>
                </div>
              </div>

              {/* Status */}
              <div className="bg-blue-50 rounded-lg p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Status</p>
                <div className="mt-2">
                  <span
                    className={cn(
                      "inline-flex items-center px-3 py-1 rounded-full text-sm font-medium",
                      editedData.status === "customer"
                        ? "bg-green-100 text-green-800"
                        : editedData.status === "prospect"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-purple-100 text-purple-800",
                    )}
                  >
                    {editedData.status}
                  </span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  <Mail size={16} />
                  Send Email
                </button>
                <button className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-foreground">
                  <Phone size={16} />
                  Call
                </button>
              </div>
            </div>
          )}

          {activeTab === "contacts" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">Associated Contacts</h3>
                <button className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
                  <Plus size={16} />
                  Add
                </button>
              </div>
              <div className="space-y-3">
                <div className="bg-blue-50 rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">John Smith</p>
                    <p className="text-sm text-muted-foreground">john@company.com</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="p-2 hover:bg-blue-100 rounded transition-colors">
                      <Phone size={16} className="text-blue-600" />
                    </button>
                    <button className="p-2 hover:bg-blue-100 rounded transition-colors">
                      <Mail size={16} className="text-blue-600" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "deals" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">Associated Deals</h3>
                <span className="text-sm text-muted-foreground">{editedData.deals} deals</span>
              </div>
              <div className="space-y-3">
                {editedData.deals > 0 ? (
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="font-medium text-foreground">Enterprise Contract</p>
                    <p className="text-sm text-muted-foreground mt-1">$500,000</p>
                    <p className="text-xs text-muted-foreground mt-2">In Negotiation</p>
                  </div>
                ) : (
                  <p className="text-muted-foreground">No deals associated with this company</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
