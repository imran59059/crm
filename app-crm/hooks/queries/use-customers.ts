import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { customersApi } from "@/lib/api/customers"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"
import type { CreateCustomerInput, UpdateCustomerInput } from "@/lib/types/customers"

export function useCustomers(params?: { search?: string }) {
  return useQuery({
    queryKey: queryKeys.customers.list(params || {}),
    queryFn: async () => {
      const response = await customersApi.getAll(params)
      return response.data
    },
  })
}

export function useIndustries() {
  return useQuery({
    queryKey: queryKeys.customers.industries(),
    queryFn: async () => {
      const response = await customersApi.getIndustries()
      return response.data
    },
  })
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: queryKeys.customers.detail(id),
    queryFn: async () => {
      const response = await customersApi.getById(id)
      return response.data
    },
    enabled: !!id,
  })
}

export function useCreateCustomer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateCustomerInput) => customersApi.create(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.customers.lists() })
        toast.success("Customer created successfully")
      } else {
        toast.error("Failed to create customer")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating customer")
    },
  })
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCustomerInput }) =>
      customersApi.update(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
        toast.success("Customer updated successfully")
      } else {
        toast.error("Failed to update customer")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating customer")
    },
  })
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => customersApi.delete(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
        toast.success(response.message || "Customer deleted successfully")
      } else {
        toast.error("Failed to delete customer")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting customer")
    },
  })
}
