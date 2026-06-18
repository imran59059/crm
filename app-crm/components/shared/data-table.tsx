"use client"

import * as React from "react"
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  VisibilityState,
  PaginationState,
  RowSelectionState,
  OnChangeFn,
  SortingState,
  Row,
} from "@tanstack/react-table"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DataTableViewOptions } from "./data-table-view-options"
import { DataTablePagination } from "./data-table-pagination"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { Loader2 } from "lucide-react"

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  pageCount?: number
  pagination?: PaginationState
  onPaginationChange?: OnChangeFn<PaginationState>
  rowSelection?: RowSelectionState
  onRowSelectionChange?: OnChangeFn<RowSelectionState>
  totalRecords?: number
  isLoading?: boolean
  onRowClick?: (row: TData) => void
  toolbar?: React.ReactNode
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  initialColumnVisibility?: VisibilityState
}

interface DataTableRowProps<TData> {
  row: Row<TData>
  onRowClick?: (row: TData) => void
  columnVisibility: VisibilityState
}

// Memoized table row component to prevent re-rendering all rows on single select
const DataTableRow = React.memo(function DataTableRow<TData>({
  row,
  onRowClick,
  columnVisibility,
}: DataTableRowProps<TData>) {
  return (
    <TableRow
      data-state={row.getIsSelected() && "selected"}
      className="hover:bg-muted/30 transition-colors cursor-pointer"
      onClick={() => onRowClick?.(row.original)}
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell key={cell.id} className="py-3">
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  )
}) as <TData>(props: DataTableRowProps<TData>) => React.JSX.Element

export function DataTable<TData, TValue>({
  columns,
  data,
  pageCount,
  pagination,
  onPaginationChange,
  rowSelection = {},
  onRowSelectionChange,
  totalRecords,
  isLoading,
  onRowClick,
  toolbar,
  sorting,
  onSortingChange,
  initialColumnVisibility = {},
}: DataTableProps<TData, TValue>) {
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>(initialColumnVisibility)
  const [isSelectingAll, setIsSelectingAll] = React.useState(false)

  // Determine if we are using manual (server-side) pagination
  const isManualPagination = pagination !== undefined && pageCount !== undefined

  // Intercept selection change to show loader for bulk operations
  const handleRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
    if (!onRowSelectionChange) return

    const currentSelectedCount = Object.keys(rowSelection).length
    const nextSelection = typeof updater === 'function' ? updater(rowSelection) : updater
    const nextSelectedCount = Object.keys(nextSelection).length

    // If change is bulk (difference is > 10 rows), show loader and defer selection computation
    const isBulk = Math.abs(nextSelectedCount - currentSelectedCount) > 10

    if (isBulk) {
      setIsSelectingAll(true)
      setTimeout(() => {
        onRowSelectionChange(updater)
        setIsSelectingAll(false)
      }, 50)
    } else {
      onRowSelectionChange(updater)
    }
  }

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: handleRowSelectionChange,
    onPaginationChange,
    onSortingChange,
    pageCount: isManualPagination ? pageCount : undefined,
    state: {
      columnVisibility,
      rowSelection,
      ...(pagination && { pagination }),
      ...(sorting && { sorting }),
    },
    manualPagination: isManualPagination,
    manualSorting: !!onSortingChange,
  })

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        {toolbar ? toolbar : <div />}
        <DataTableViewOptions table={table} />
      </div>
      <div className="rounded-md border flex-1 overflow-auto bg-background relative">
        {isSelectingAll && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] flex flex-col items-center justify-center z-50">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="text-xs font-semibold text-muted-foreground mt-2">Selecting all rows...</span>
          </div>
        )}
        {isLoading ? (
          <SkeletonLoader type="table" count={10} className="p-6" />
        ) : (
          <Table>
            <TableHeader className="bg-muted/50 sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead key={header.id} className="text-xs font-semibold uppercase text-muted-foreground whitespace-nowrap">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <DataTableRow
                    key={row.id}
                    row={row}
                    onRowClick={onRowClick}
                    columnVisibility={columnVisibility}
                  />
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
      <div className="py-2">
        <DataTablePagination table={table} totalRecords={totalRecords} />
      </div>
    </div>
  )
}
