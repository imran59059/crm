"use client"

import { useState } from "react"
import { X, ArrowLeft, ArrowRight, Mail, Phone, MessageSquare, CheckCircle2, ChevronDown, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { useContact } from "@/hooks/queries/use-contacts"
import type { Contact } from "@/lib/types/contacts"
import { Loader2 } from "lucide-react"

interface ContactDetailsProps {
  contact: Contact | null
  onClose: () => void
  allContacts: Contact[]
  currentIndex: number
  onNavigate: (index: number) => void
  isEmbedded?: boolean
}

export function ContactDetails({ contact: initialContact, onClose, allContacts, currentIndex, onNavigate, isEmbedded }: ContactDetailsProps) {
  const { data: fetchedContact, isLoading } = useContact(initialContact?.id || "")
  const contact = fetchedContact || initialContact
  
  const [activeTab, setActiveTab] = useState("overview")
  const [expandedSections, setExpandedSections] = useState<string[]>(["channels", "information"])

  if (!contact) return null

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => (prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]))
  }

  const handlePrevContact = () => {
    if (currentIndex > 0) {
      onNavigate(currentIndex - 1)
    }
  }

  const handleNextContact = () => {
    if (currentIndex < allContacts.length - 1) {
      onNavigate(currentIndex + 1)
    }
  }

  const getContactInitials = () => {
    const firstInitial = contact.first_name?.charAt(0) || ""
    const lastInitial = contact.last_name?.charAt(0) || ""
    return (firstInitial + lastInitial).toUpperCase()
  }

  const getContactFullName = () => {
    return `${contact.first_name || ""} ${contact.last_name || ""}`.trim()
  }

  const bodyContent = (
    <>
        {/* Tabs */}
        <div className="border-b border-border px-4 md:px-6 flex gap-4 md:gap-6 flex-shrink-0 overflow-x-auto">
          {["Overview", "History", "Lists"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab.toLowerCase())}
              className={cn(
                "py-3 px-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                activeTab === tab.toLowerCase()
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 p-4 md:p-6">
              {/* Left Column */}
              <div className="md:col-span-2 space-y-4 md:space-y-6">
                {/* Channels */}
                <div className="border border-border rounded-lg">
                  <button
                    onClick={() => toggleSection("channels")}
                    className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                  >
                    <h3 className="font-semibold text-foreground">Channels (0)</h3>
                    <ChevronDown
                      size={18}
                      className={cn("transition-transform", expandedSections.includes("channels") ? "rotate-180" : "")}
                    />
                  </button>
                  {expandedSections.includes("channels") && (
                    <div className="border-t border-border p-4 bg-muted/30">
                      <p className="text-sm text-muted-foreground text-center py-4">
                        {getContactFullName()} does not have active subscriptions right now
                      </p>
                    </div>
                  )}
                </div>

                {/* Email Campaigns */}
                <div className="border border-border rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-4">Email campaigns</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-2xl font-bold text-foreground">0</p>
                      <p className="text-sm text-muted-foreground">Sent</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">0%</p>
                      <p className="text-sm text-muted-foreground">Delivered (0)</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">0%</p>
                      <p className="text-sm text-muted-foreground">Unique opening (0)</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground">0%</p>
                      <p className="text-sm text-muted-foreground">Unique clicks (0)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-4 md:space-y-6">
                {/* Information */}
                <div className="border border-border rounded-lg">
                  <button
                    onClick={() => toggleSection("information")}
                    className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors border-b border-border"
                  >
                    <h3 className="font-semibold text-foreground">Information</h3>
                    <ChevronDown
                      size={18}
                      className={cn(
                        "transition-transform",
                        expandedSections.includes("information") ? "rotate-180" : "",
                      )}
                    />
                  </button>
                  {expandedSections.includes("information") && (
                    <div className="p-4 space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-blue-600 uppercase mb-1">First Name</p>
                        <p className="text-sm text-foreground">{contact.first_name || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-blue-600 uppercase mb-1">Last Name</p>
                        <p className="text-sm text-foreground">{contact.last_name || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-blue-600 uppercase mb-1">Email</p>
                        <p className="text-sm text-foreground">{contact.email}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-blue-600 uppercase mb-1">Phone</p>
                        <p className="text-sm text-foreground">{contact.phone || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-blue-600 uppercase mb-1">Position</p>
                        <p className="text-sm text-foreground">{contact.position || "-"}</p>
                      </div>
                      {contact.is_vip && (
                        <div>
                          <p className="text-xs font-semibold text-blue-600 uppercase mb-1">VIP Status</p>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            ⭐ VIP
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Customers */}
                <div className="border border-border rounded-lg">
                  <div className="p-4 border-b border-border">
                    <h3 className="font-semibold text-foreground">Customer</h3>
                  </div>
                  <div className="p-4">
                    {contact.customer_name ? (
                      <p className="text-sm text-foreground">{contact.customer_name}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">No customer associated</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="p-4 md:p-6">
              <div className="border border-border rounded-lg p-6 text-center min-h-[600px] flex items-center justify-center">
                <p className="text-muted-foreground">No history available for this contact</p>
              </div>
            </div>
          )}

          {activeTab === "lists" && (
            <div className="p-4 md:p-6">
              <div className="border border-border rounded-lg p-6 text-center min-h-[600px] flex items-center justify-center">
                <p className="text-muted-foreground">No lists assigned to this contact</p>
              </div>
            </div>
          )}
        </div>
    </>
  )

  if (isEmbedded) {
    return (
        <div className="flex flex-col h-full overflow-hidden">
            {bodyContent}
        </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-stretch justify-end animate-in fade-in duration-300 backdrop-blur-[2px]">
      <div className="w-full md:ml-auto md:max-w-4xl lg:max-w-5xl bg-background flex flex-col h-[90vh] md:h-full overflow-hidden rounded-t-[2.5rem] md:rounded-none animate-in slide-in-from-bottom md:slide-in-from-right duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-2xl relative">
        {/* Header */}
        <div className="border-b border-border p-4 md:p-6 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
              title="Close"
            >
              <X size={20} />
            </button>
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
              {getContactInitials()}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-base md:text-xl font-bold text-foreground truncate">{getContactFullName()}</h1>
              <p className="text-xs md:text-sm text-muted-foreground truncate hidden sm:block">{contact.position || "No position"}</p>
            </div>
          </div>

          {/* Navigation - Hidden on Mobile */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            <span className="text-sm text-muted-foreground">
              {currentIndex + 1} of {allContacts.length}
            </span>
            <button
              onClick={handlePrevContact}
              disabled={currentIndex === 0}
              className="p-2 hover:bg-muted rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              onClick={handleNextContact}
              disabled={currentIndex === allContacts.length - 1}
              className="p-2 hover:bg-muted rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowRight size={18} />
            </button>
          </div>

          {/* Action Buttons - Hidden on Mobile */}
          <div className="hidden md:flex gap-2 ml-4 flex-shrink-0">
            <button className="p-2 hover:bg-muted rounded-lg transition-colors" title="Note">
              <MessageSquare size={20} />
            </button>
            <button className="p-2 hover:bg-muted rounded-lg transition-colors" title="Email">
              <Mail size={20} />
            </button>
            <button className="p-2 hover:bg-muted rounded-lg transition-colors" title="Call">
              <Phone size={20} />
            </button>
            <button className="p-2 hover:bg-muted rounded-lg transition-colors" title="Task">
              <CheckCircle2 size={20} />
            </button>
            <button className="p-2 hover:bg-muted rounded-lg transition-colors" title="More">
              <span className="text-2xl">⋯</span>
            </button>
          </div>
        </div>
        {bodyContent}
      </div>
    </div>
  )
}

