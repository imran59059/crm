import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { contactsApi, contactListsApi } from "@/lib/api/contacts"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"
import type { CreateContactInput, UpdateContactInput, CreateContactListInput } from "@/lib/types/contacts"

// --- Contact Hooks ---

export function useContacts(params?: { list_id?: string; search?: string; status?: string; customer_id?: string }) {
  return useQuery({
    queryKey: queryKeys.contacts.list(params || {}),
    queryFn: async () => {
      const response = await contactsApi.getAll(params)
      return response.data
    },
  })
}

export function useContact(id: string) {
  return useQuery({
    queryKey: queryKeys.contacts.detail(id),
    queryFn: async () => {
      const response = await contactsApi.getById(id)
      return response.data
    },
    enabled: !!id,
  })
}

export function useContactStats() {
  return useQuery({
    queryKey: queryKeys.contacts.stats(),
    queryFn: async () => {
      const response = await contactsApi.getStats()
      return response.data
    },
  })
}

export function useCreateContact() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateContactInput) => contactsApi.create(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.lists() })
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.stats() })
        queryClient.invalidateQueries({ queryKey: queryKeys.contactLists.all })
        toast.success("Contact created successfully")
      } else {
        toast.error("Failed to create contact")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating contact")
    },
  })
}

export function useUpdateContact() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateContactInput }) =>
      contactsApi.update(id, data),
    onSuccess: (response, variables) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.contactLists.all })
        toast.success("Contact updated successfully")
      } else {
        toast.error("Failed to update contact")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating contact")
    },
  })
}

export function useDeleteContact() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => contactsApi.delete(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.all })
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.stats() })
        queryClient.invalidateQueries({ queryKey: queryKeys.contactLists.all })
        toast.success(response.message || "Contact deleted successfully")
      } else {
        toast.error("Failed to delete contact")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting contact")
    },
  })
}

// --- Contact List Hooks ---

export function useContactLists() {
  return useQuery({
    queryKey: queryKeys.contactLists.all,
    queryFn: async () => {
      const response = await contactListsApi.getAll()
      return response.data
    },
  })
}

export function useCreateContactList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateContactListInput) => contactListsApi.create(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contactLists.all })
        toast.success("Contact list created successfully")
      } else {
        toast.error("Failed to create contact list")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating contact list")
    },
  })
}

export function useUpdateContactList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateContactListInput> }) =>
      contactListsApi.update(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contactLists.all })
        toast.success("Contact list updated successfully")
      } else {
        toast.error("Failed to update contact list")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating contact list")
    },
  })
}

export function useDeleteContactList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => contactListsApi.delete(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contactLists.all })
        toast.success(response.message || "Contact list deleted successfully")
      } else {
        toast.error("Failed to delete contact list")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting contact list")
    },
  })
}
