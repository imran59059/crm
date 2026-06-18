import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { leadsApi } from "@/lib/api/leads"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"
import type { CreateLeadInput, UpdateLeadInput, ConvertLeadInput, LeadList } from "@/lib/types/leads"

export function useLeads(params?: { status?: string; source?: string; search?: string; owner_id?: string; list_id?: string; page?: number; limit?: number; lead_quality?: string; sortBy?: string; sortOrder?: string }) {
  return useQuery({
    queryKey: queryKeys.leads.list(params || {}),
    queryFn: async () => {
      const response = await leadsApi.getAll(params)
      return response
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
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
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

export function useUpdateLead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLeadInput }) =>
      leadsApi.update(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
        toast.success("Lead updated successfully")
      } else {
        toast.error("Failed to update lead")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating lead")
    },
  })
}

export function useUpdateLeadStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status, remarks, sub_status }: { id: string; status: string; remarks?: string; sub_status?: string }) =>
      leadsApi.updateStatus(id, status, remarks, sub_status),
    onSuccess: (response, variables) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.deals.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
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
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
        // Also invalidate contacts/deals/customers as they are created during conversion
        queryClient.invalidateQueries({ queryKey: ['contacts'] })
        queryClient.invalidateQueries({ queryKey: ['deals'] })
        queryClient.invalidateQueries({ queryKey: ['customers'] })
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
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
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

export function useBulkAssignLeads() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ leadIds, ownerId }: { leadIds: string[]; ownerId: string | null }) =>
      leadsApi.bulkAssign(leadIds, ownerId),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        toast.success(response.message || "Leads assigned successfully")
      } else {
        toast.error(response.message || "Failed to assign leads")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred during bulk assignment")
    },
  })
}

export function useBulkAddLeadsToList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ leadIds, listId }: { leadIds: string[]; listId: string }) =>
      leadsApi.bulkAddToList(leadIds, listId),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leads.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
        toast.success(response.message || "Leads added to list successfully")
      } else {
        toast.error(response.message || "Failed to add leads to list")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred during bulk list addition")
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
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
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

// --- Lead List Hooks ---

export function useLeadLists() {
  return useQuery({
    queryKey: queryKeys.leadLists.all,
    queryFn: async () => {
      const response = await leadsApi.getLeadLists()
      return response.data
    },
  })
}

export function useCreateLeadList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { name: string; description?: string }) => leadsApi.createLeadList(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
        toast.success("Lead list created successfully")
      } else {
        toast.error("Failed to create lead list")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating lead list")
    },
  })
}

export function useUpdateLeadList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, name, description }: { id: string; name: string; description?: string }) =>
      leadsApi.updateLeadList(id, name, description),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
        toast.success("Lead list updated successfully")
      } else {
        toast.error("Failed to update lead list")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating lead list")
    },
  })
}

export function useDeleteLeadList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => leadsApi.deleteLeadList(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.leadLists.all })
        toast.success(response?.message || "Lead list deleted successfully")
      } else {
        toast.error("Failed to delete lead list")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting lead list")
    },
  })
}
