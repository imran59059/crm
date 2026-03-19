import { useQuery } from "@tanstack/react-query"
import { usersApi } from "@/lib/api/users"
import { queryKeys } from "@/lib/constants/query-keys"

export function useUsers(params?: Parameters<typeof usersApi.getAll>[0]) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: async () => {
      const response = await usersApi.getAll(params)
      return response.data || []
    },
  })
}
