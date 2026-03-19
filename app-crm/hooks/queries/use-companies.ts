import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { companiesApi } from "@/lib/api/companies"
import { queryKeys } from "@/lib/constants/query-keys"
import { toast } from "sonner"
import type { CreateCompanyInput, UpdateCompanyInput } from "@/lib/types/companies"

export function useCompanies(params?: { search?: string }) {
  return useQuery({
    queryKey: queryKeys.companies.list(params || {}),
    queryFn: async () => {
      const response = await companiesApi.getAll(params)
      return response.data
    },
  })
}

export function useIndustries() {
  return useQuery({
    queryKey: queryKeys.companies.industries(),
    queryFn: async () => {
      const response = await companiesApi.getIndustries()
      return response.data
    },
  })
}

export function useCompany(id: string) {
  return useQuery({
    queryKey: queryKeys.companies.detail(id),
    queryFn: async () => {
      const response = await companiesApi.getById(id)
      return response.data
    },
    enabled: !!id,
  })
}

export function useCreateCompany() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateCompanyInput) => companiesApi.create(data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.companies.lists() })
        toast.success("Company created successfully")
      } else {
        toast.error("Failed to create company")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while creating company")
    },
  })
}

export function useUpdateCompany() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCompanyInput }) =>
      companiesApi.update(id, data),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.companies.all })
        toast.success("Company updated successfully")
      } else {
        toast.error("Failed to update company")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while updating company")
    },
  })
}

export function useDeleteCompany() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => companiesApi.delete(id),
    onSuccess: (response) => {
      if (response.success) {
        queryClient.invalidateQueries({ queryKey: queryKeys.companies.all })
        toast.success(response.message || "Company deleted successfully")
      } else {
        toast.error("Failed to delete company")
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "An error occurred while deleting company")
    },
  })
}
