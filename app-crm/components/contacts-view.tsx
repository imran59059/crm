"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Mail, Phone, MoreVertical, Trash2, Edit2, Loader2, Users, Building2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { ContactDetails } from "./contact-details"
import { CreateContactDialog } from "./contacts/create-contact-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { contactsApi, contactListsApi } from "@/lib/api/contacts"
import { useAuthStore } from "@/lib/store/auth-store"
import type { Contact, ContactList } from "@/lib/types/contacts"

const LIST_COLORS = [
  "from-blue-500 to-cyan-500",
  "from-purple-500 to-pink-500",
  "from-green-500 to-emerald-500",
]

export function ContactsView() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [lists, setLists] = useState<ContactList[]>([])
  const [selectedListId, setSelectedListId] = useState<string>("")
  const [searchTerm, setSearchTerm] = useState("")
  const [showNewListInput, setShowNewListInput] = useState(false)
  const [newListName, setNewListName] = useState("")
  const [editingListId, setEditingListId] = useState<string | null>(null)
  const [editingListName, setEditingListName] = useState("")
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [selectedContactIndex, setSelectedContactIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingContacts, setIsLoadingContacts] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  // Permission checks
  const hasCreatePermission = useAuthStore((state) => state.hasPermission("create_contact"))

  // Fetch contact lists on mount
  useEffect(() => {
    fetchContactLists()
  }, [])

  // Fetch contacts when list or search changes
  useEffect(() => {
    if (lists.length > 0) {
      fetchContacts()
    }
  }, [selectedListId, searchTerm])

  const fetchContactLists = async () => {
    try {
      setIsLoading(true)
      const response = await contactListsApi.getAll()

      // Add "All Contacts" as the first virtual list
      const allContactsList: ContactList = {
        id: "all",
        name: "All Contacts",
        description: "All contacts in your CRM",
        member_count: 0, // Will be updated when contacts are fetched
        created_at: new Date().toISOString(),
      }

      setLists([allContactsList, ...response.data])
      // Set "All Contacts" as default
      setSelectedListId("all")
    } catch (error) {
      toast.error("Failed to load contact lists")
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchContacts = async () => {
    try {
      setIsLoadingContacts(true)
      const response = await contactsApi.getAll({
        list_id: selectedListId === "all" ? undefined : selectedListId || undefined,
        search: searchTerm || undefined,
      })
      setContacts(response.data)

      // Update "All Contacts" member count
      if (selectedListId === "all") {
        setLists(prevLists =>
          prevLists.map(list =>
            list.id === "all"
              ? { ...list, member_count: response.data.length }
              : list
          )
        )
      }
    } catch (error) {
      toast.error("Failed to load contacts")
      console.error(error)
    } finally {
      setIsLoadingContacts(false)
    }
  }

  const handleCreateList = async () => {
    if (newListName.trim()) {
      try {
        const response = await contactListsApi.create({ name: newListName })
        await fetchContactLists()
        setSelectedListId(response.data.id)
        setNewListName("")
        setShowNewListInput(false)
        toast.success("Contact list created")
      } catch (error) {
        toast.error("Failed to create list")
        console.error(error)
      }
    }
  }

  const handleDeleteList = async (listId: string) => {
    if (listId === "all") return
    if (!confirm("Are you sure you want to delete this list? Contacts will not be deleted, only the group.")) return

    try {
      await contactListsApi.delete(listId)
      toast.success("List deleted successfully")
      if (selectedListId === listId) {
        setSelectedListId("all")
      }
      fetchContactLists()
    } catch (error) {
      toast.error("Failed to delete list")
      console.error(error)
    }
  }

  const handleRenameList = async (listId: string, newName: string) => {
    const list = lists.find(l => l.id === listId)
    if (!list || list.name === newName) {
      setEditingListId(null)
      return
    }

    if (newName.trim()) {
      try {
        await contactListsApi.update(listId, { name: newName })
        toast.success("List renamed successfully")
        setEditingListId(null)
        fetchContactLists()
      } catch (error) {
        toast.error("Failed to rename list")
        console.error(error)
      }
    } else {
      setEditingListId(null)
    }
  }

  const currentList = lists.find((list) => list.id === selectedListId)

  const handleSelectContact = (contact: Contact) => {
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
    try {
      // Determine new list_ids array
      let newListIds: string[] = []
      if (newListId === "none") {
        newListIds = []
      } else {
        newListIds = [newListId] // Moving to a single list for now as per "move" requirement
      }

      await contactsApi.update(contact.id, {
        list_ids: newListIds
      })

      toast.success("Contact moved successfully")
      fetchContacts()
      fetchContactLists()
    } catch (error) {
      toast.error("Failed to move contact")
      console.error(error)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Hidden on Mobile */}
      <div className="hidden md:flex w-64 border-r border-border bg-muted/30 flex-col">
        <div className="p-4 border-b border-border">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Lists</h2>

          {/* Create New List */}
          {showNewListInput ? (
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleCreateList()}
                placeholder="List name..."
                className="flex-1 px-3 py-2 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <button
                onClick={handleCreateList}
                className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewListInput(true)}
              className="w-full px-3 py-2 text-sm border border-dashed border-border rounded-lg text-muted-foreground hover:bg-background hover:text-foreground transition-colors flex items-center justify-center gap-2"
            >
              <Plus size={16} />
              New List
            </button>
          )}
        </div>
        {/* Lists */}
        <div className="flex-1 overflow-auto">
          {lists.map((list, index) => (
            <div
              key={list.id}
              className={cn(
                "p-3 mx-2 my-1 rounded-lg cursor-pointer transition-all group flex items-center justify-between",
                selectedListId === list.id ? "bg-blue-600 text-white" : "hover:bg-muted text-foreground",
              )}
            >
              <div onClick={() => setSelectedListId(list.id)} className="flex-1 flex items-center gap-2 min-w-0">
                {list.id === "all" ? (
                  <Users size={16} className="flex-shrink-0" />
                ) : (
                  <div className={cn("w-3 h-3 rounded-full flex-shrink-0 bg-gradient-to-r", getListColor(index))} />
                )}
                {editingListId === list.id ? (
                  <input
                    type="text"
                    value={editingListName}
                    onChange={(e) => setEditingListName(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") handleRenameList(list.id, editingListName)
                    }}
                    onBlur={() => handleRenameList(list.id, editingListName)}
                    className="flex-1 px-2 py-1 text-sm bg-transparent border border-white rounded focus:outline-none"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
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
                    className={cn("p-1 rounded hover:bg-opacity-20 hover:bg-white transition-colors")}
                  >
                    <Edit2 size={14} />
                  </button>
                  {lists.length > 2 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteList(list.id)
                      }}
                      className={cn("p-1 rounded hover:bg-red-500 hover:bg-opacity-20 transition-colors")}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full">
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
              <button
                onClick={() => setShowCreateDialog(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
              >
                <Plus size={18} />
                Add Contact
              </button>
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
                  className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1.5 font-medium flex-shrink-0"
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
                className="w-full pl-9 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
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
                className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Contacts Table - Desktop Only */}
        <div className="flex-1 overflow-auto hidden md:block">
          {isLoadingContacts ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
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
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                          {getContactInitials(contact)}
                        </div>
                        <span className="font-medium text-foreground">{getContactFullName(contact)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-blue-600 cursor-pointer">
                        <Mail size={16} />
                        {contact.email}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-blue-600 cursor-pointer">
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
                    <td className="px-6 py-4">
                      <button className="text-muted-foreground hover:text-foreground transition-colors p-2">
                        <MoreVertical size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {!isLoadingContacts && contacts.length === 0 && (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <p>No contacts found. Try adjusting your search or add a new contact.</p>
            </div>
          )}
        </div>

        {/* Contact Cards - Mobile Only */}
        <div className="flex-1 overflow-auto md:hidden p-4">
          {isLoadingContacts ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-3">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => handleSelectContact(contact)}
                  className="bg-card border border-border rounded-lg p-4 space-y-3 cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary/50 active:scale-[0.98]"
                >
                  {/* Header */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                      {getContactInitials(contact)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base truncate">{getContactFullName(contact)}</h3>
                      {contact.position && (
                        <p className="text-sm text-muted-foreground truncate">{contact.position}</p>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        // More options menu
                      }}
                      className="p-2 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
                    >
                      <MoreVertical size={18} className="text-muted-foreground" />
                    </button>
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
          )}

          {!isLoadingContacts && contacts.length === 0 && (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <p className="text-center">No contacts found. Try adjusting your search or add a new contact.</p>
            </div>
          )}
        </div>
      </div>

      {/* Contact Details Modal */}
      {selectedContact && (
        <ContactDetails
          contact={selectedContact}
          onClose={() => setSelectedContact(null)}
          allContacts={contacts}
          currentIndex={selectedContactIndex}
          onNavigate={handleNavigateContact}
        />
      )}

      {/* Create Contact Dialog */}
      <CreateContactDialog
        open={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSuccess={() => {
          fetchContacts()
          fetchContactLists()
        }}
        selectedListId={selectedListId}
        availableLists={lists}
      />
    </div>
  )
}
