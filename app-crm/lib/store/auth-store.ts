import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, AuthState, LoginCredentials, LoginResponse } from '@/lib/types/auth'
import { apiClient } from '@/lib/api/client'

interface AuthStore extends AuthState {
    login: (credentials: LoginCredentials) => Promise<void>
    logout: () => void
    setUser: (user: User | null) => void
    hasPermission: (permission: string) => boolean
    hasAnyPermission: (permissions: string[]) => boolean
}

export const useAuthStore = create<AuthStore>()(
    persist(
        (set, get) => ({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,

            login: async (credentials: LoginCredentials) => {
                set({ isLoading: true })
                try {
                    const response = await apiClient.post<LoginResponse>('/auth/login', credentials)

                    const { token, user } = response.data

                    // Store token in localStorage
                    if (typeof window !== 'undefined') {
                        localStorage.setItem('auth_token', token)
                    }

                    set({
                        user,
                        token,
                        isAuthenticated: true,
                        isLoading: false,
                    })
                } catch (error) {
                    set({ isLoading: false })
                    throw error
                }
            },

            logout: () => {
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('auth_token')
                }
                set({
                    user: null,
                    token: null,
                    isAuthenticated: false,
                })
            },

            setUser: (user: User | null) => {
                set({ user, isAuthenticated: !!user })
            },

            hasPermission: (permission: string) => {
                const { user } = get()
                return user?.permissions?.includes(permission) ?? false
            },

            hasAnyPermission: (permissions: string[]) => {
                const { user } = get()
                return permissions.some(perm => user?.permissions?.includes(perm)) ?? false
            },
        }),
        {
            name: 'auth-storage',
            partialize: (state) => ({
                user: state.user,
                token: state.token,
                isAuthenticated: state.isAuthenticated,
            }),
        }
    )
)
