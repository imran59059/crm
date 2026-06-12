"use client"

import { useState } from "react"
import { X, ArrowLeft, ArrowRight, Mail, Phone, MapPin, Globe, Users, TrendingUp, Edit2, Plus, Loader2, Building2, DollarSign } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCustomer } from "@/hooks/queries/use-customers"
import { useContacts, useContactLists } from "@/hooks/queries/use-contacts"
import { CreateContactDialog } from "./contacts/create-contact-dialog"
import type { Customer } from "@/lib/types/customers"
import type { Contact } from "@/lib/types/contacts"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"

interface CustomerDetailsProps {
    customer: Customer | null
    onClose: () => void
    customers: Customer[]
    currentIndex: number
    onNavigate: (index: number) => void
    isEmbedded?: boolean
}

export function CustomerDetails({ 
    customer: initialCustomer, 
    onClose, 
    customers, 
    currentIndex, 
    onNavigate,
    isEmbedded = false 
}: CustomerDetailsProps) {
    const { data: fetchedCustomer } = useCustomer(initialCustomer?.id || "")
    const customer = fetchedCustomer || initialCustomer
    
    // Fetch contacts for this customer
    const { data: contactsResponse, isLoading: isLoadingContacts } = useContacts({ 
        customer_id: customer?.id 
    })
    const contacts = contactsResponse || []

    const { data: contactListsResponse } = useContactLists()
    const contactLists = contactListsResponse || []
    
    const [activeTab, setActiveTab] = useState("overview")
    const [isCreateContactOpen, setIsCreateContactOpen] = useState(false)

    if (!customer) return null

  const handlePrevious = () => {
    if (currentIndex > 0) {
      onNavigate(currentIndex - 1)
    }
  }

  const handleNext = () => {
    if (currentIndex < customers.length - 1) {
      onNavigate(currentIndex + 1)
    }
  }

  console.log({customer})

  const content = (
    <div className="flex flex-col h-full bg-background">
        {/* Navigation - Only show if not embedded (fallback) or if needed within drawer */}
        {!isEmbedded && (
            <div className="border-b border-border p-4 flex items-center justify-between bg-muted/30">
                <div className="flex items-center gap-3 flex-1">
                    <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="flex-1">
                        <h2 className="text-lg font-semibold text-foreground">{customer.name}</h2>
                        <p className="text-xs text-muted-foreground">{customer.industry}</p>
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
                        disabled={currentIndex === customers.length - 1}
                        className="p-1 hover:bg-muted rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <ArrowRight size={18} />
                    </button>
                    <button onClick={onClose} className="p-1 hover:bg-muted rounded transition-colors">
                        <X size={20} />
                    </button>
                </div>
            </div>
        )}

        {/* Tabs */}
        <div className="border-b border-border flex gap-6 px-6 bg-background">
          {[
            { id: "overview", label: "Overview", icon: Building2 },
            { id: "contacts", label: "Contacts", icon: Users },
            { id: "deals", label: "Deals", icon: TrendingUp }
          ].map((tab) => (
            <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                "py-4 text-sm font-semibold border-b-2 transition-all flex items-center gap-2",
                activeTab === tab.id
                    ? "text-blue-600 border-blue-600"
                    : "text-muted-foreground border-transparent hover:text-foreground",
                )}
            >
                <tab.icon className="h-4 w-4" />
                {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto bg-slate-50/50 dark:bg-slate-900/50">
          {activeTab === "overview" && (
            <div className="p-6 space-y-6">
              {/* Customer Information */}
              <div className="bg-background border border-border rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Information</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Customer Name</p>
                    <p className="text-sm font-semibold text-foreground">{customer.name}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Industry</p>
                    <p className="text-sm font-semibold text-foreground">{customer.industry || "—"}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Website</p>
                    <a
                      href={customer.website?.startsWith('http') ? customer.website : `https://${customer.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-blue-600 hover:underline flex items-center gap-2"
                    >
                      <Globe size={14} className="text-blue-500" />
                      {customer.website || "—"}
                    </a>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Revenue</p>
                    <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <DollarSign size={14} className="text-emerald-500" />
                      {customer.revenue || "—"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Employees</p>
                    <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Users size={14} className="text-indigo-500" />
                      {customer.employees || "—"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Location</p>
                    <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <MapPin size={14} className="text-rose-500" />
                      {[customer.city, customer.country].filter(Boolean).join(", ") || "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex gap-3">
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all shadow-md shadow-blue-500/20 active:scale-95">
                  <Mail size={16} />
                  Send Email
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-background border border-border rounded-xl font-bold text-sm hover:bg-muted transition-all active:scale-95">
                  <Phone size={16} />
                  Call
                </button>
              </div>
            </div>
          )}

          {activeTab === "contacts" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Associated Contacts</h3>
                  <p className="text-xs text-muted-foreground mt-1">{contacts.length} contacts found</p>
                </div>
                <button 
                  onClick={() => setIsCreateContactOpen(true)}
                  className="h-9 w-9 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600 hover:bg-blue-600 hover:text-white transition-all shadow-sm active:scale-95"
                >
                  <Plus size={18} />
                </button>
              </div>

              {isLoadingContacts ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 bg-muted/50 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : contacts.length > 0 ? (
                <div className="space-y-3">
                  {contacts.map((contact: Contact) => (
                    <div key={contact.id} className="bg-background border border-border rounded-xl p-4 flex items-center justify-between shadow-sm hover:border-blue-500/30 transition-colors group">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-md">
                          {contact.first_name[0]}{contact.last_name[0]}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-foreground">{contact.first_name} {contact.last_name}</p>
                          <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">{contact.position || "Contact"}</p>
                        </div>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {contact.phone && (
                          <a href={`tel:${contact.phone}`} className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors">
                            <Phone size={16} />
                          </a>
                        )}
                        <a href={`mailto:${contact.email}`} className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors">
                          <Mail size={16} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-muted/20 rounded-2xl border border-dashed border-border">
                  <Users className="h-10 w-10 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-muted-foreground">No contacts associated with this customer</p>
                  <button 
                    onClick={() => setIsCreateContactOpen(true)}
                    className="mt-3 text-xs font-bold text-blue-600 hover:underline"
                  >
                    Add your first contact
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "deals" && (
            <div className="p-6 text-center py-20 bg-background/50 border border-dashed border-border m-6 rounded-2xl">
              <TrendingUp className="h-10 w-10 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-sm font-bold text-muted-foreground">No deals associated yet</p>
              <button className="mt-4 text-xs font-bold text-blue-600 hover:underline px-4 py-2">Create First Deal</button>
            </div>
          )}
        </div>

        <CreateContactDialog 
          open={isCreateContactOpen}
          onClose={() => setIsCreateContactOpen(false)}
          availableLists={contactLists}
          selectedListId={undefined}
          currentCustomerId={customer.id} 
          currentCustomerName={customer.name} 
        />
    </div>
  )

  if (isEmbedded) {
    return content
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-stretch justify-end animate-in fade-in duration-300 backdrop-blur-[2px]">
      <div className="w-full md:ml-auto md:max-w-3xl lg:max-w-4xl bg-background flex flex-col h-[90vh] md:h-full overflow-hidden rounded-t-[2.5rem] md:rounded-none animate-in slide-in-from-bottom md:slide-in-from-right duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-2xl relative">
        {content}
      </div>
    </div>
  )
}
