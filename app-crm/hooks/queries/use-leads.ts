import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { leadsApi } from "@/lib/api/leads"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"
import type { CreateLeadInput, ConvertLeadInput } from "@/lib/types/leads"

export function useLeads(params?: { status?: string; source?: string; search?: string; owner_id?: string }) {
  return useQuery({
    queryKey: queryKeys.leads.list(params || {}),
    queryFn: async () => {
      const response = await leadsApi.getAll(params)
      return response.data
    },
  })
}

export function useLead(id: string) {
  return useQuery({
    queryKey: queryKeys.leads.detail(id),
    queryFn: async () => {
      const response = await leadsApi.getById(id)
      return response.data
    },
    enabled: !!id,
  })
}

export function useCreateLead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateLeadInput) => leadsApi.create(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.lists() })
        toast.success("Lead created successfully")
      } else {
        toast.error("Failed to create lead")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating the lead")
    },
  })
}

export function useUpdateLeadStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status, remarks }: { id: string; status: string; remarks?: string }) =>
      leadsApi.updateStatus(id, status, remarks),
    onSuccess: (response, variables) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        toast.success("Lead status updated successfully")
      } else {
        toast.error(response.message || "Failed to update status")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating status")
    },
  })
}

export function useConvertLead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ConvertLeadInput }) =>
      leadsApi.convert(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        // Also invalidate contacts/deals/companies as they are created during conversion
        queryClient.invalidateQueries({ queryKey: ['contacts'] })
        queryClient.invalidateQueries({ queryKey: ['deals'] })
        queryClient.invalidateQueries({ queryKey: ['companies'] })
        toast.success("Lead converted successfully")
      } else {
        toast.error(response.message || "Failed to convert lead")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while converting the lead")
    },
  })
}

export function useBulkUpdateLeadStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ leadIds, status, remarks }: { leadIds: string[]; status: string; remarks?: string }) =>
      leadsApi.bulkUpdateStatus(leadIds, status, remarks),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        toast.success(response.message || "Leads updated successfully")
      } else {
        toast.error(response.message || "Failed to update leads")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred during bulk update")
    },
  })
}

export function useBulkDeleteLeads() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (leadIds: string[]) => leadsApi.bulkDelete(leadIds),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        toast.success(response.message || "Leads deleted successfully")
      } else {
        toast.error(response.message || "Failed to delete leads")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting leads")
    },
  })
}

export function useImportLeads() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (leads: CreateLeadInput[]) => leadsApi.import(leads),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        toast.success(response.message || "Leads imported successfully")
      } else {
        toast.error(response.message || "Failed to import leads")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred during import")
    },
  })
}
