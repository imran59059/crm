"use client"

import { useState } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { Lead } from "@/lib/types/leads"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Mail, Phone, MoreVertical, Edit2, Trash2, Loader2, UserCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { DataTableColumnHeader } from "@/components/shared/data-table-column-header"

export interface LeadColumnDependencies {
  statuses: any[]
  lists: any[]
  users: any[]
  canEditLead: boolean
  canDeleteLead: boolean
  canAssignLead: boolean
  canCreateLead: boolean
  updatingStatusId?: string
  onUpdateStatus: (leadId: string, status: string, subStatus?: string) => void
  onDeleteLead: (leadId: string) => void
  onMoveLead: (lead: Lead, newListId: string) => void
  onUpdateOwner: (leadId: string, newOwnerId: string) => void
  onEditLead: (lead: Lead) => void
}

const getLeadInitials = (lead: Lead) => {
  return `${lead.first_name[0] || ''}${lead.last_name[0] || ''}`.toUpperCase()
}

const getLeadFullName = (lead: Lead) => {
  return `${lead.first_name || ''} ${lead.last_name || ''}`.trim()
}

const RowCheckbox = ({ row }: { row: any }) => {
  const [isLoading, setIsLoading] = useState(false)

  const handleCheckedChange = (value: boolean) => {
    setIsLoading(true)
    setTimeout(() => {
      row.toggleSelected(!!value)
      setIsLoading(false)
    }, 400)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-4 w-4">
        {/* <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> */}
        <img
          src="https://i.gifer.com/ZZ5H.gif"
          alt="Loading..."
          width={20}
          height={20}
        />
      </div>
    )
  }

  return (
    <Checkbox
      className="border-slate-500"
      checked={row.getIsSelected()}
      onCheckedChange={handleCheckedChange}
      aria-label="Select row"
    />
  )
}

export const getLeadColumns = ({
  statuses,
  lists,
  users,
  canEditLead,
  canDeleteLead,
  canAssignLead,
  canCreateLead,
  updatingStatusId,
  onUpdateStatus,
  onDeleteLead,
  onMoveLead,
  onUpdateOwner,
  onEditLead,
}: LeadColumnDependencies): ColumnDef<Lead>[] => [
    {
      id: "select",
      header: ({ table }) => (
        <div className="px-1" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            className="border-slate-500"
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all"
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="px-1" onClick={(e) => e.stopPropagation()}>
          <RowCheckbox row={row} />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Name" />
      ),
      cell: ({ row }) => {
        const lead = row.original
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary/80 from-blue-500 to-cyan-500 text-white text-xs">
                {getLeadInitials(lead)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="font-medium text-sm">{getLeadFullName(lead)}</span>
              <span
                className={cn(
                  "text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded w-fit mt-1",
                  lead.lead_quality === "hot"
                    ? "bg-red-500/10 text-red-600 border border-red-500/20"
                    : lead.lead_quality === "warm"
                      ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                      : "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                )}
              >
                {lead.lead_quality || "Cold"}
              </span>
            </div>
          </div>
        )
      },
    },
    {
      accessorKey: "email",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Email" />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-[150px]">
          <Mail className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="truncate">{row.original.email}</span>
        </div>
      ),
    },
    {
      accessorKey: "phone",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Mobile No." />
      ),
      enableSorting: true,
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-[120px]">
          <Phone className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="truncate">{row.original.phone || "—"}</span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Status" />
      ),
      cell: ({ row }) => {
        const lead = row.original
        const statusObj = statuses.find((s) => s.value === lead.status)
        const isConverted =
          statusObj?.category === "CONVERTED" || lead.status === "converted"
        const statusLabel = statusObj?.label || lead.status

        const statusStyle = isConverted
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
          : statusObj
            ? {
              backgroundColor: `${statusObj.color}15`,
              color: statusObj.color,
              borderColor: `${statusObj.color}30`,
            }
            : undefined

        const content = (
          <>
            {updatingStatusId === lead.id && (
              <Loader2 className="h-3 w-3 animate-spin mr-1" />
            )}
            {statusLabel}
            {lead.status === "qualified" && lead.sub_status && (
              <span className="ml-1 opacity-90 text-[10px] font-semibold">
                •{" "}
                {lead.sub_status === "interested_in_demo"
                  ? "Demo"
                  : lead.sub_status === "interested_in_proposal"
                    ? "Proposal"
                    : "Consume"}
              </span>
            )}
          </>
        )

        return (
          <div onClick={(e) => e.stopPropagation()} className="min-w-[140px]">
            {isConverted ? (
              <Badge
                variant="outline"
                className={cn(
                  "cursor-not-allowed opacity-75",
                  typeof statusStyle === "string" ? statusStyle : ""
                )}
                style={typeof statusStyle === "object" ? statusStyle : {}}
              >
                {content}
              </Badge>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Badge
                    variant="outline"
                    className={cn(
                      "cursor-pointer hover:opacity-80 transition-opacity",
                      typeof statusStyle === "string" ? statusStyle : "",
                      updatingStatusId === lead.id &&
                      "opacity-50 pointer-events-none"
                    )}
                    style={typeof statusStyle === "object" ? statusStyle : {}}
                  >
                    {content}
                  </Badge>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
                  {statuses
                    .filter((s) => s.is_active)
                    .map((status) => (
                      <DropdownMenuItem
                        key={status.id}
                        onClick={() => onUpdateStatus(lead.id, status.value)}
                        disabled={lead.status === status.value}
                      >
                        <div className="flex items-center gap-2 w-full justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: status.color }}
                            />
                            {status.label}
                          </div>
                          {status.category === "CONVERTED" && (
                            <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </div>
                      </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: "company_name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Company" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-foreground min-w-[120px] block truncate">
          {row.original.company_name || "—"}
        </span>
      ),
    },
    {
      accessorKey: "current_score",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="ICP Score" />
      ),
      cell: ({ row }) => {
        const score = row.original.current_score || 0
        return (
          <div className="flex items-center gap-2 min-w-[80px]">
            <div
              className={cn(
                "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                score >= 80
                  ? "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
                  : score >= 40
                    ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20"
                    : "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20"
              )}
            >
              {score} %
            </div>
          </div>
        )
      },
    },
    {
      accessorKey: "source",
      header: "Source",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground max-w-[120px] truncate">
          {row.original.source || "—"}
        </div>
      ),
    },
    {
      id: "list",
      header: "List",
      enableSorting: false,
      cell: ({ row }) => {
        const lead = row.original
        const listId = lead.list_ids?.[0]
        const listIndex = lists.findIndex((l) => l.id === listId)
        const LIST_COLORS = [
          "bg-blue-500",
          "bg-purple-500",
          "bg-green-500",
        ]
        const colorClass =
          listIndex >= 0
            ? LIST_COLORS[listIndex % LIST_COLORS.length]
            : "bg-slate-400"

        return (
          <div onClick={(e) => e.stopPropagation()} className="min-w-[140px]">
            <Select
              value={listId || "none"}
              onValueChange={(value) => onMoveLead(lead, value)}
            >
              <SelectTrigger
                disabled={!canCreateLead}
                className="h-7 w-fit min-w-[120px] text-[11px] font-semibold rounded-full bg-muted/60 hover:bg-muted border-none transition-all px-3 shadow-sm focus:ring-0"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "w-1.5 h-1.5 rounded-full shadow-sm",
                      !listId ? "bg-slate-400" : colorClass
                    )}
                  />
                  <SelectValue placeholder="Assign List" />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border/50">
                <SelectItem value="none" className="text-xs">
                  <span>No List</span>
                </SelectItem>
                {lists
                  .filter((l) => l.id !== "all")
                  .map((list) => (
                    <SelectItem key={list.id} value={list.id} className="text-xs">
                      <span>{list.name}</span>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        )
      },
    },
    {
      id: "assignee",
      header: "Assignee",
      enableSorting: false,
      cell: ({ row }) => {
        const lead = row.original
        return (
          <div onClick={(e) => e.stopPropagation()} className="min-w-[120px]">
            <DropdownMenu>
              <DropdownMenuTrigger asChild disabled={!canAssignLead}>
                <div className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-1 rounded-md transition-colors w-fit">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="bg-muted text-[10px] font-bold">
                      {lead.owner_name
                        ? lead.owner_name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()
                        : "—"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm text-muted-foreground truncate max-w-[80px]">
                    {lead.owner_name || "Unassigned"}
                  </span>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="rounded-xl border-border/50 max-h-[250px] overflow-y-auto"
              >
                <DropdownMenuItem
                  className="text-xs cursor-pointer"
                  onClick={() => onUpdateOwner(lead.id, "unassigned")}
                  disabled={!lead.owner_id}
                >
                  Unassigned
                </DropdownMenuItem>
                {users.map((user: any) => (
                  <DropdownMenuItem
                    key={user.id}
                    className="text-xs cursor-pointer"
                    onClick={() => onUpdateOwner(lead.id, user.id)}
                    disabled={lead.owner_id === user.id}
                  >
                    <div className="flex items-center gap-2">
                      <Avatar className="h-4 w-4">
                        <AvatarFallback className="bg-muted text-[8px]">
                          {`${user.first_name[0] || ""}${user.last_name?.[0] || ""
                            }`.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span>
                        {user.first_name} {user.last_name || ""}
                      </span>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
    {
      accessorKey: "creator_name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Created By" />
      ),
      cell: ({ row }) => {
        const lead = row.original
        return (
          <div className="flex items-center gap-2 min-w-[120px]">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="bg-muted text-xs">
                {lead.creator_name
                  ? lead.creator_name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                  : "—"}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground truncate max-w-[80px]">
              {lead.creator_name || "System"}
            </span>
          </div>
        )
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const lead = row.original
        return (
          <div
            className="flex items-center justify-end gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {/* <DropdownMenuItem
                  disabled={!canEditLead}
                  onClick={() => onEditLead(lead)}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit Lead
                </DropdownMenuItem> */}
                {lead.status === "qualified" && (
                  <>
                    <DropdownMenuSeparator />
                    <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                      Interest Options
                    </div>
                    <DropdownMenuItem
                      className={cn(
                        "text-xs cursor-pointer",
                        lead.sub_status === "interested_in_demo" &&
                        "bg-primary/10 text-primary font-bold hover:bg-primary/15"
                      )}
                      onClick={() =>
                        onUpdateStatus(
                          lead.id,
                          "qualified",
                          "interested_in_demo"
                        )
                      }
                    >
                      Interested in Demo
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className={cn(
                        "text-xs cursor-pointer",
                        lead.sub_status === "interested_in_proposal" &&
                        "bg-primary/10 text-primary font-bold hover:bg-primary/15"
                      )}
                      onClick={() =>
                        onUpdateStatus(
                          lead.id,
                          "qualified",
                          "interested_in_proposal"
                        )
                      }
                    >
                      Interested in Proposal
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className={cn(
                        "text-xs cursor-pointer",
                        lead.sub_status === "interested_to_consume" &&
                        "bg-primary/10 text-primary font-bold hover:bg-primary/15"
                      )}
                      onClick={() =>
                        onUpdateStatus(
                          lead.id,
                          "qualified",
                          "interested_to_consume"
                        )
                      }
                    >
                      Interested to Consume
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => onDeleteLead(lead.id)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Lead
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]
