const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

class ApiClient {
    private baseUrl: string

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl
    }

    private getAuthHeader(): HeadersInit {
        const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
        return token ? { Authorization: `Bearer ${token}` } : {}
    }

    async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`

        const config: RequestInit = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...this.getAuthHeader(),
                ...options.headers,
            },
        }

        try {
            const response = await fetch(url, config)
            
            if (response.status === 401 && !endpoint.startsWith('/auth/')) {
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('auth_token')
                    localStorage.removeItem('auth-storage')
                    window.location.href = '/login'
                }
            }

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'API request failed')
            }

            return data
        } catch (error) {
            console.error('API Error:', error)
            throw error
        }
    }

    async get<T>(endpoint: string): Promise<T> {
        return this.request<T>(endpoint, { method: 'GET' })
    }

    async post<T>(endpoint: string, body?: unknown): Promise<T> {
        return this.request<T>(endpoint, {
            method: 'POST',
            body: JSON.stringify(body),
        })
    }

    async patch<T>(url: string, data?: any): Promise<T> {
        return this.request<T>(url, {
            method: 'PATCH',
            body: data ? JSON.stringify(data) : undefined,
        })
    }

    async put<T>(url: string, data?: any): Promise<T> {
        return this.request<T>(url, {
            method: 'PUT',
            body: data ? JSON.stringify(data) : undefined,
        })
    }

    async delete<T>(url: string): Promise<T> {
        return this.request<T>(url, {
            method: 'DELETE',
        })
    }
}

export const apiClient = new ApiClient(API_BASE_URL)
