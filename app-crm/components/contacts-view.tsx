"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Mail, Phone, MoreVertical, Trash2, Edit2, Loader2, Users, Building2, ArrowLeft, ArrowRight, UserCheck } from "lucide-react"
import { useDrawerStore } from "@/hooks/use-drawer-store"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { ContactDetails } from "./contact-details"
import { CreateContactForm } from "./contacts/create-contact-form"
import { EditContactForm } from "./contacts/edit-contact-form"
import { CreateContactFormData } from "@/lib/validations/contacts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { contactsApi, contactListsApi } from "@/lib/api/contacts"
import { useContacts, useContactLists, useContactStats, useCreateContactList, useDeleteContactList, useUpdateContactList, useDeleteContact, useUpdateContact, useCreateContact } from "@/hooks/queries/use-contacts"
import { useLoadingStore } from "@/lib/store/use-loading-store"
import { useAuthStore } from "@/lib/store/auth-store"
import { Skeleton } from "@/components/ui/skeleton"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"
import type { Contact, ContactList } from "@/lib/types/contacts"
import { useMemo } from "react"

const LIST_COLORS = [
  "from-blue-500 to-cyan-500",
  "from-purple-500 to-pink-500",
  "from-green-500 to-emerald-500",
]

const EMPTY_ARRAY: any[] = []

export function ContactsView() {
  const [selectedListId, setSelectedListId] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  
  const { data: contactListsData = EMPTY_ARRAY, isLoading: isLoadingLists } = useContactLists()
  const { data: contactStats } = useContactStats()
  const { data: contacts = EMPTY_ARRAY, isLoading: isLoadingContacts, refetch: refetchContacts } = useContacts({
    list_id: selectedListId === "all" ? undefined : selectedListId || undefined,
    search: searchTerm || undefined,
  })

  const lists = useMemo(() => {
    const allContactsList: ContactList = {
      id: "all",
      name: "All Contacts",
      description: "All contacts in your CRM",
      member_count: contactStats?.total_contacts || 0,
      created_at: new Date().toISOString(),
    }
    return [allContactsList, ...contactListsData]
  }, [contactListsData, contactStats])

  const createListMutation = useCreateContactList()
  const deleteListMutation = useDeleteContactList()
  const updateListMutation = useUpdateContactList()
  const deleteContactMutation = useDeleteContact()
  const updateContactMutation = useUpdateContact()
  const createContactMutation = useCreateContact()

  const [showNewListInput, setShowNewListInput] = useState(false)
  const [editingListId, setEditingListId] = useState<string | null>(null)
  const [editingListName, setEditingListName] = useState("")
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [selectedContactIndex, setSelectedContactIndex] = useState(0)
  
  const showListsSkeleton = useDelayedLoading(isLoadingLists)
  const showContactsSkeleton = useDelayedLoading(isLoadingContacts)
  const { startLoading, stopLoading } = useLoadingStore()
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [listToDelete, setListToDelete] = useState<ContactList | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [contactToEdit, setContactToEdit] = useState<Contact | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null)
  const [isDeleteContactOpen, setIsDeleteContactOpen] = useState(false)
  const openDrawer = useDrawerStore((state) => state.openDrawer)
  const closeDrawer = useDrawerStore((state) => state.closeDrawer)

  useEffect(() => {
    if (selectedContact) {
      setShowCreateDialog(false)
      setShowEditDialog(false)
      openDrawer({
        title: getContactFullName(selectedContact),
        description: selectedContact.position || "Contact Details",
        badge: selectedContact.is_vip ? (
          <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20">
            ⭐ VIP
          </span>
        ) : null,
        icon: (
          <div className="w-10 h-10 bg-gradient-to-br from-primary/80 to-primary rounded-full flex items-center justify-center text-primary-foreground font-bold text-xs flex-shrink-0 shadow-md border-2 border-background">
            {getContactInitials(selectedContact)}
          </div>
        ),
        headerExtras: (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 bg-muted/30 px-2 py-1 rounded-md border border-border/50">
              <span className="text-[10px] font-bold text-muted-foreground whitespace-nowrap">
                {selectedContactIndex + 1} of {contacts.length}
              </span>
            </div>
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                onClick={() => handleNavigateContact(selectedContactIndex - 1)}
                disabled={selectedContactIndex === 0}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                onClick={() => handleNavigateContact(selectedContactIndex + 1)}
                disabled={selectedContactIndex === contacts.length - 1}
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center gap-1 border-l border-border/50 pl-3 ml-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                title="Send Email"
              >
                <Mail className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                title="Call Details"
              >
                <Phone className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ),
        size: 'xl',
        onClose: () => {
          setSelectedContact(null)
          closeDrawer()
        },
        footer: (
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedContact(null)
                closeDrawer()
              }}
            >
              Close
            </Button>
            <Button
              size="sm"
              className="bg-primary text-primary-foreground"
              disabled={true} // Placeholder for now
            >
              <UserCheck className="h-4 w-4 mr-2" />
              Actions
            </Button>
          </div>
        ),
        content: (
          <ContactDetails
            contact={selectedContact}
            onClose={() => {
              setSelectedContact(null)
              closeDrawer()
            }}
            allContacts={contacts}
            currentIndex={selectedContactIndex}
            onNavigate={handleNavigateContact}
            isEmbedded={true}
          />
        )
      })
    }
  }, [selectedContact, selectedContactIndex, contacts])

  const isAnyMutationPending = 
    createListMutation.isPending || 
    deleteListMutation.isPending || 
    updateListMutation.isPending || 
    deleteContactMutation.isPending || 
    updateContactMutation.isPending;

  // Permission checks
  const hasCreatePermission = useAuthStore((state) => state.hasPermission("create_contact"))

  useEffect(() => {
    if (showCreateDialog) {
      setSelectedContact(null)
      setShowEditDialog(false)
      openDrawer({
        title: "Add New Contact",
        description: "Fill in the details to create a new contact in your CRM.",
        icon: (
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500/80 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-md border-2 border-background">
            <Plus className="h-5 w-5" />
          </div>
        ),
        size: 'xl',
        onClose: () => {
          setShowCreateDialog(false)
          closeDrawer()
        },
        footer: (
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setShowCreateDialog(false)
                closeDrawer()
              }}
              disabled={createContactMutation.isPending}
            >
              Discard Changes
            </Button>
            <Button
              size="sm"
              type="submit"
              form="create-contact-form"
              className="bg-primary text-primary-foreground min-w-[120px]"
              disabled={createContactMutation.isPending}
            >
              {createContactMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4 mr-2" />
                  Create Contact
                </>
              )}
            </Button>
          </div>
        ),
        content: (
          <CreateContactForm
            onSubmit={(data: CreateContactFormData) => {
              const cleanData = {
                  ...data,
                  phone: data.phone || undefined,
                  position: data.position || undefined,
                  customer_id: data.customer_id || undefined,
                  list_ids: data.list_ids?.length ? data.list_ids : undefined,
              }
              createContactMutation.mutate(cleanData, {
                  onSuccess: () => {
                      setShowCreateDialog(false)
                      closeDrawer()
                  }
              })
            }}
            onCancel={() => {
              setShowCreateDialog(false)
              closeDrawer()
            }}
            selectedListId={selectedListId}
            availableLists={lists}
            isPending={createContactMutation.isPending}
          />
        )
      })
    }
  }, [showCreateDialog, lists, selectedListId, createContactMutation.isPending])

  const handleCreateList = async (name: string) => {
    if (name.trim()) {
      createListMutation.mutate({ name }, {
        onSuccess: (response) => {
            if (response.success) {
                setSelectedListId(response.data.id)
                setShowNewListInput(false)
            }
        },
        onSettled: () => {
            setShowNewListInput(false)
        }
      })
    } else {
      setShowNewListInput(false)
    }
  }

  const handleDeleteList = (list: ContactList) => {
    if (list.id === "all") return
    setListToDelete(list)
    setIsDeleteDialogOpen(true)
  }

  const confirmDeleteList = async () => {
    if (!listToDelete) return
    deleteListMutation.mutate(listToDelete.id, {
        onSuccess: () => {
            if (selectedListId === listToDelete.id) {
                setSelectedListId("all")
            }
            setIsDeleteDialogOpen(false)
            setListToDelete(null)
        }
    })
  }

  const handleRenameList = async (listId: string, newName: string) => {
    const list = lists.find(l => l.id === listId)
    if (!list || list.name === newName) {
      setEditingListId(null)
      return
    }

    if (newName.trim()) {
      updateListMutation.mutate({ id: listId, data: { name: newName } }, {
        onSuccess: () => {
            setEditingListId(null)
        }
      })
    } else {
      setEditingListId(null)
    }
  }

  useEffect(() => {
    if (showEditDialog && contactToEdit) {
      openDrawer({
        title: "Edit Contact",
        description: `Update information for ${contactToEdit.first_name} ${contactToEdit.last_name}.`,
        icon: (
          <div className="w-10 h-10 bg-gradient-to-br from-primary/80 to-primary/60 rounded-full flex items-center justify-center text-primary-foreground font-bold text-xs flex-shrink-0 shadow-md border-2 border-background">
            <Edit2 className="h-5 w-5" />
          </div>
        ),
        size: 'xl',
        onClose: () => {
          setShowEditDialog(false)
          setContactToEdit(null)
          closeDrawer()
        },
        footer: (
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setShowEditDialog(false)
                setContactToEdit(null)
                closeDrawer()
              }}
              disabled={updateContactMutation.isPending}
            >
              Discard Changes
            </Button>
            <Button
              size="sm"
              type="submit"
              form="edit-contact-form"
              className="bg-primary text-primary-foreground min-w-[120px]"
              disabled={updateContactMutation.isPending}
            >
              {updateContactMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4 mr-2" />
                  Update Contact
                </>
              )}
            </Button>
          </div>
        ),
        content: (
          <EditContactForm
            contact={contactToEdit}
            onSubmit={(data: CreateContactFormData) => {
              if (!contactToEdit) return;
              const cleanData = {
                  ...data,
                  phone: data.phone || undefined,
                  position: data.position || undefined,
                  customer_id: data.customer_id || undefined,
                  list_ids: data.list_ids?.length ? data.list_ids : undefined,
              }
              updateContactMutation.mutate({ id: contactToEdit.id, data: cleanData }, {
                  onSuccess: () => {
                      setShowEditDialog(false)
                      setContactToEdit(null)
                      closeDrawer()
                  }
              })
            }}
            onCancel={() => {
              setShowEditDialog(false)
              setContactToEdit(null)
              closeDrawer()
            }}
            availableLists={lists}
            isPending={updateContactMutation.isPending}
          />
        )
      })
    }
  }, [showEditDialog, contactToEdit, lists, updateContactMutation.isPending])

  const handleEditContact = (e: React.MouseEvent, contact: Contact) => {
    e.stopPropagation()
    setSelectedContact(null)
    setShowCreateDialog(false)
    setContactToEdit(contact)
    setShowEditDialog(true)
  }

  const handleDeleteContactAction = (e: React.MouseEvent, contact: Contact) => {
    e.stopPropagation()
    setContactToDelete(contact)
    setIsDeleteContactOpen(true)
  }

  const confirmDeleteContact = async () => {
    if (!contactToDelete) return
    deleteContactMutation.mutate(contactToDelete.id, {
        onSuccess: () => {
            setIsDeleteContactOpen(false)
            setContactToDelete(null)
        }
    })
  }

  const currentList = lists.find((list) => list.id === selectedListId)

  const handleSelectContact = (contact: Contact) => {
    setShowCreateDialog(false)
    setSelectedContact(contact)
    const index = contacts.findIndex((c) => c.id === contact.id)
    setSelectedContactIndex(index)
  }

  const handleNavigateContact = (index: number) => {
    if (index >= 0 && index < contacts.length) {
      const contact = contacts[index]
      setSelectedContact(contact)
      setSelectedContactIndex(index)
    }
  }

  const getContactInitials = (contact: Contact) => {
    const firstInitial = contact.first_name?.charAt(0) || ""
    const lastInitial = contact.last_name?.charAt(0) || ""
    return (firstInitial + lastInitial).toUpperCase()
  }

  const getContactFullName = (contact: Contact) => {
    return `${contact.first_name || ""} ${contact.last_name || ""}`.trim()
  }

  const getListColor = (index: number) => {
    return LIST_COLORS[index % LIST_COLORS.length]
  }

  const handleMoveContact = async (contact: Contact, newListId: string) => {
    const newListIds = newListId === "none" ? [] : [newListId]

    updateContactMutation.mutate({
        id: contact.id,
        data: {
          list_ids: newListIds
        }
    })
  }

  // if (isLoading) {
  //   return (
  //     <div className="flex items-center justify-center h-full">
  //       <Loader2 className="h-8 w-8 animate-spin text-primary" />
  //     </div>
  //   )
  // }

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Hidden on Mobile */}
      <div className="hidden md:flex w-64 border-r border-border bg-muted/30 flex-col">
        <div className="p-4 border-b border-border">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Lists</h2>

          {/* Create New List Section */}
          <div className="mt-1 px-1">
            {showNewListInput ? (
              <ListInputItem
                onSave={handleCreateList}
                onCancel={() => setShowNewListInput(false)}
                placeholder="Untitled List"
              />
            ) : (
              <button
                onClick={() => setShowNewListInput(true)}
                className="w-full px-4 py-2.5 text-sm border border-border border-dashed rounded-xl text-muted-foreground hover:bg-card hover:text-primary hover:border-primary/50 hover:shadow-md hover:shadow-primary/5 transition-all duration-300 flex items-center justify-center gap-2 group font-medium"
              >
                <div className="p-1 rounded-md bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                  <Plus size={14} />
                </div>
                New List
              </button>
            )}
          </div>
        </div>
        {/* Lists */}
        <div className="flex-1 overflow-auto">
          {showListsSkeleton ? (
            <SkeletonLoader type="list" count={8} />
          ) : isLoadingLists ? null : (
            lists.map((list, index) => (
              <div
                key={list.id}
                className={cn(
                  "p-3 mx-2 my-1 rounded-lg cursor-pointer transition-all group flex items-center justify-between",
                  selectedListId === list.id ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground",
                )}
              >
                <div onClick={() => setSelectedListId(list.id)} className="flex-1 flex items-center gap-2 min-w-0">
                  {list.id === "all" ? (
                    <Users size={16} className="flex-shrink-0" />
                  ) : (
                    <div className={cn("w-3 h-3 rounded-full flex-shrink-0 bg-gradient-to-r", getListColor(index))} />
                  )}
                  {editingListId === list.id ? (
                    <ListInputItem
                      initialValue={list.name}
                      onSave={(newName) => handleRenameList(list.id, newName)}
                      onCancel={() => setEditingListId(null)}
                      className="flex-1 py-1"
                    />
                  ) : (
                    <>
                      <span className="truncate text-sm font-medium">{list.name}</span>
                      <span className="text-xs opacity-75 flex-shrink-0">{list.member_count}</span>
                    </>
                  )}
                </div>
                {list.id !== "all" && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingListId(list.id)
                        setEditingListName(list.name)
                      }}
                      className={cn("p-1 rounded hover:bg-opacity-20 hover:bg-muted transition-colors")}
                    >
                      <Edit2 size={14} />
                    </button>
                    {lists.length > 2 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteList(list)
                        }}
                        className={cn("p-1 rounded hover:bg-red-500 hover:bg-opacity-20 transition-colors")}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full min-w-0">
        {/* Header */}
        <div className="border-b border-border p-4 md:p-6">
          {/* Desktop Header */}
          <div className="hidden md:flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-3">
                {currentList && (
                  currentList.id === "all" ? (
                    <Users size={20} className="text-primary" />
                  ) : (
                    <div className={cn("w-4 h-4 rounded-full bg-gradient-to-r", getListColor(lists.findIndex(l => l.id === selectedListId)))} />
                  )
                )}
                <h1 className="text-2xl font-bold text-foreground">{currentList?.name || "Contacts"}</h1>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {contacts.length} contacts{selectedListId === "all" ? "" : " in this list"}
              </p>
            </div>
            {hasCreatePermission && (
              <Button
                onClick={() => {
                  setSelectedContact(null)
                  setShowCreateDialog(true)
                }}
                className="gap-2"
              >
                <Plus size={18} />
                Add Contact
              </Button>
            )}
          </div>

          {/* Mobile Header - Compact */}
          <div className="md:hidden space-y-3">
            <div className="flex items-center justify-between gap-2">
              {/* List Selector + Count */}
              <Select value={selectedListId} onValueChange={setSelectedListId}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Select list" />
                </SelectTrigger>
                <SelectContent>
                  {lists.map((list) => (
                    <SelectItem key={list.id} value={list.id}>
                      <div className="flex items-center gap-2">
                        {list.id === "all" ? (
                          <Users size={14} />
                        ) : (
                          <div className={cn("w-2 h-2 rounded-full bg-gradient-to-r", getListColor(lists.findIndex(l => l.id === list.id)))} />
                        )}
                        <span>{list.name}</span>
                        <span className="text-xs text-muted-foreground ml-auto">({list.member_count})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Add Button */}
              {hasCreatePermission && (
                <button
                  onClick={() => setShowCreateDialog(true)}
                  className="bg-primary text-primary-foreground px-3 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-1.5 font-medium flex-shrink-0"
                >
                  <Plus size={16} />
                  <span>Add</span>
                </button>
              )}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <input
                type="text"
                placeholder="Search contacts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
              />
            </div>
          </div>

          {/* Desktop Search */}
          <div className="hidden md:flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <input
                type="text"
                placeholder="Search by name, email, or company..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Contacts Table - Desktop Only */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden hidden md:block">
          {showContactsSkeleton ? (
            <SkeletonLoader type="table" count={8} className="p-6" />
          ) : isLoadingContacts ? null : (
            <table className="w-full">
              <thead className="bg-muted border-b border-border sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Phone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Position
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    List
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr
                    key={contact.id}
                    onClick={() => handleSelectContact(contact)}
                    className="border-b border-border hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-primary/80 to-primary rounded-full flex items-center justify-center text-primary-foreground text-xs font-semibold">
                          {getContactInitials(contact)}
                        </div>
                        <span className="font-medium text-foreground">{getContactFullName(contact)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary cursor-pointer">
                        <Mail size={16} />
                        {contact.email}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary cursor-pointer">
                        <Phone size={16} />
                        {contact.phone || "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-foreground">{contact.company_name || "-"}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{contact.position || "-"}</td>
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <Select
                        value={contact.list_ids?.[0] || "none"}
                        onValueChange={(value) => handleMoveContact(contact, value)}
                      >
                        <SelectTrigger className="h-7 w-fit min-w-[120px] text-[11px] font-semibold rounded-full bg-muted/60 hover:bg-muted border-none transition-all px-3 shadow-sm">
                          <div className="flex items-center gap-2">
                            {(() => {
                              const listId = contact.list_ids?.[0]
                              if (!listId) return <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              const listIndex = lists.findIndex((l) => l.id === listId)
                              return (
                                <div
                                  className={cn("w-1.5 h-1.5 rounded-full bg-gradient-to-r shadow-sm", getListColor(listIndex))}
                                />
                              )
                            })()}
                            <SelectValue placeholder="Assign List" />
                          </div>
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-border/50">
                          <SelectItem value="none" className="text-xs">
                            <div className="flex items-center gap-2">
                              {/* <div className="w-1.5 h-1.5 rounded-full bg-slate-400" /> */}
                              <span>No List</span>
                            </div>
                          </SelectItem>
                          {lists
                            .filter((l) => l.id !== "all")
                            .map((list) => {
                              const listIndex = lists.findIndex((l) => l.id === list.id)
                              return (
                                <SelectItem key={list.id} value={list.id} className="text-xs">
                                  <div className="flex items-center gap-2">
                                    {/* <div
                                      className={cn("w-1.5 h-1.5 rounded-full bg-gradient-to-r", getListColor(listIndex))}
                                    /> */}
                                    <span>{list.name}</span>
                                  </div>
                                </SelectItem>
                              )
                            })}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted font-bold">
                            <MoreVertical size={18} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-border shadow-xl">
                          <DropdownMenuItem
                            onClick={(e) => contact && handleEditContact(e as any, contact)}
                            className="flex items-center gap-2 py-2 cursor-pointer"
                          >
                            <Edit2 size={14} className="text-primary" />
                            <span>Edit Contact</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={(e) => contact && handleDeleteContactAction(e as any, contact)}
                            className="flex items-center gap-2 py-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                          >
                            <Trash2 size={14} />
                            <span>Delete Contact</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {(!isLoadingContacts && !showContactsSkeleton && contacts.length === 0) && (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <p>No contacts found. Try adjusting your search or add a new contact.</p>
            </div>
          )}
        </div>

        {/* Contact Cards - Mobile Only */}
        <div className="flex-1 overflow-auto md:hidden p-4">
          {showContactsSkeleton ? (
            <SkeletonLoader type="contact-row" count={5} />
          ) : isLoadingContacts ? null : (
            <>
              <div className="space-y-3">
                {contacts.map((contact) => (
                  <div
                    key={contact.id}
                    onClick={() => handleSelectContact(contact)}
                    className="bg-card border border-border rounded-lg p-4 space-y-3 cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary/50 active:scale-[0.98]"
                  >
                    {/* Header */}
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary/80 to-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-semibold flex-shrink-0">
                        {getContactInitials(contact)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base truncate">{getContactFullName(contact)}</h3>
                        {contact.position && (
                          <p className="text-sm text-muted-foreground truncate">{contact.position}</p>
                        )}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="p-2 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
                          >
                            <MoreVertical size={18} className="text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl border-border shadow-xl w-48">
                          <DropdownMenuItem
                            onClick={(e) => handleEditContact(e as any, contact)}
                            className="flex items-center gap-2 py-3 cursor-pointer"
                          >
                            <Edit2 size={16} className="text-primary" />
                            <span className="font-medium">Edit Details</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={(e) => handleDeleteContactAction(e as any, contact)}
                            className="flex items-center gap-2 py-3 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                          >
                            <Trash2 size={16} />
                            <span className="font-medium">Delete Contact</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Contact Info */}
                    <div className="space-y-2">
                      <a
                        href={`mailto:${contact.email}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2 text-sm group"
                      >
                        <Mail size={16} className="text-muted-foreground flex-shrink-0" />
                        <span className="text-primary group-hover:underline truncate">{contact.email}</span>
                      </a>
                      {contact.phone && (
                        <a
                          href={`tel:${contact.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2 text-sm group"
                        >
                          <Phone size={16} className="text-muted-foreground flex-shrink-0" />
                          <span className="text-primary group-hover:underline">{contact.phone}</span>
                        </a>
                      )}
                      {contact.company_name && (
                        <div className="flex items-center gap-2 text-sm">
                          <Building2 size={16} className="text-muted-foreground flex-shrink-0" />
                          <span className="text-muted-foreground truncate">{contact.company_name}</span>
                        </div>
                      )}

                      {/* List Selector - Mobile */}
                      <div className="pt-3 border-t border-border/50 mt-2" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">List</span>
                          <Select
                            value={contact.list_ids?.[0] || "none"}
                            onValueChange={(value) => handleMoveContact(contact, value)}
                          >
                            <SelectTrigger className="h-7 w-[140px] text-[11px] font-semibold rounded-full bg-muted/60 border-none transition-all px-3">
                              <div className="flex items-center gap-2">
                                {(() => {
                                  const listId = contact.list_ids?.[0]
                                  if (!listId) return <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                  const listIndex = lists.findIndex((l) => l.id === listId)
                                  return (
                                    <div
                                      className={cn("w-1.5 h-1.5 rounded-full bg-gradient-to-r shadow-sm", getListColor(listIndex))}
                                    />
                                  )
                                })()}
                                <SelectValue placeholder="Assign List" />
                              </div>
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-border/50">
                              <SelectItem value="none" className="text-xs">
                                <div className="flex items-center gap-2">
                                  {/* <div className="w-1.5 h-1.5 rounded-full bg-slate-400" /> */}
                                  <span>No List</span>
                                </div>
                              </SelectItem>
                              {lists
                                .filter((l) => l.id !== "all")
                                .map((list) => {
                                  const listIndex = lists.findIndex((l) => l.id === list.id)
                                  return (
                                    <SelectItem key={list.id} value={list.id} className="text-xs">
                                      <div className="flex items-center gap-2">
                                        <div
                                          className={cn("w-1.5 h-1.5 rounded-full bg-gradient-to-r", getListColor(listIndex))}
                                        />
                                        <span>{list.name}</span>
                                      </div>
                                    </SelectItem>
                                  )
                                })}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {contacts.length === 0 && (
                <div className="flex items-center justify-center h-64 text-muted-foreground">
                  <p className="text-center">No contacts found. Try adjusting your search or add a new contact.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Edit Contact Dialog Placeholder - Managed by Global Drawer */}


      {/* Delete Contact Confirmation Dialog */}
      <AlertDialog open={isDeleteContactOpen} onOpenChange={setIsDeleteContactOpen}>
        <AlertDialogContent className="rounded-2xl border-none shadow-2xl animate-in zoom-in-95 duration-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <div className="p-2 rounded-full bg-destructive/10 text-destructive">
                <Trash2 size={20} />
              </div>
              Delete Contact?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground text-sm py-2">
              Are you sure you want to delete <span className="font-semibold text-foreground">"{getContactFullName(contactToDelete || ({} as any))}"</span>?
              <br />
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="rounded-xl border-border hover:bg-muted transition-colors font-medium text-foreground">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteContact}
              className="rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-destructive/20 border-none"
            >
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl border-none shadow-2xl animate-in zoom-in-95 duration-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <div className="p-2 rounded-full bg-destructive/10 text-destructive">
                <Trash2 size={20} />
              </div>
              Delete List?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground text-sm py-2">
              Are you sure you want to delete <span className="font-semibold text-foreground">"{listToDelete?.name}"</span>?
              <br />
              All contacts in this list will remain, only the collection will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="rounded-xl border-border hover:bg-muted transition-colors font-medium text-foreground">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteList}
              className="rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-destructive/20 border-none"
            >
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function ListInputItem({
  initialValue = "",
  onSave,
  onCancel,
  placeholder = "List name...",
  className = ""
}: {
  initialValue?: string
  onSave: (val: string) => void
  onCancel: () => void
  placeholder?: string
  className?: string
}) {
  const [value, setValue] = useState(initialValue)

  return (
    <div className={cn("relative group animate-in slide-in-from-top-1 duration-200", className)}>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave(value)
          if (e.key === "Escape") onCancel()
        }}
        onBlur={() => onSave(value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-3 py-2 text-sm border-2 border-primary/50 rounded-xl bg-background text-foreground shadow-sm focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-muted-foreground/30"
        autoFocus
        onClick={(e) => e.stopPropagation()}
      />
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-primary pointer-events-none">
        <Edit2 size={14} className="stroke-[2.5px]" />
      </div>
    </div>
  )
}
