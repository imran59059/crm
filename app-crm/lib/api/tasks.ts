import { apiClient } from "./client"

export interface Task {
    id: string
    title: string
    description: string
    priority: "High" | "Medium" | "Low"
    date: string
    owner: string // This will be the name when fetching. When creating, backend assigns to self if omitted.
    customer: string
    completed: boolean
    due_date?: string // Backend returns due_date
    assigned_to?: string
    customer_id?: string
}

export const tasksApi = {
    // Get all tasks with optional filters
    getTasks: (params?: { status?: string, priority?: string, limit?: number }) => {
        const query = new URLSearchParams(params as any).toString()
        const url = query ? `/tasks?${query}` : '/tasks'
        return apiClient.get<any>(url)
    },

    // Create a new task
    createTask: (data: Partial<Task>) => {
        // Map frontend 'date' to 'date' (which controller expects) or handle mapping
        // Controller expects: title, description, priority, date, customer_name (optional)
        return apiClient.post("/tasks", {
            ...data,
            customer_name: data.customer
        })
    },

    // Update task (toggle status)
    updateTask: (id: string, data: Partial<Task>) => {
        return apiClient.put(`/tasks/${id}`, data)
    },

    // Delete a task
    deleteTask: (id: string) => {
        return apiClient.delete(`/tasks/${id}`)
    }
}
