"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Plus, Trash2, Check, Loader2, Edit2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { tasksApi, type Task } from "@/lib/api/tasks"
import { usersApi } from "@/lib/api/users"
import { companiesApi } from "@/lib/api/companies"
import { toast } from "sonner"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"

export function TasksView() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [companies, setCompanies] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingTasks, setIsLoadingTasks] = useState(false)
  const showSkeleton = useDelayedLoading(isLoadingTasks)
  const [filterPriority, setFilterPriority] = useState<"All" | "High" | "Medium" | "Low" | "Completed">("All")
  const [showNewTaskModal, setShowNewTaskModal] = useState(false)
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "Medium",
    date: "",
    assigned_to: "", // ID
    company_id: "", // ID
  })
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      if (tasks.length === 0) setIsLoadingTasks(true)
      const [tasksRes, usersRes, companiesRes] = await Promise.all([
        tasksApi.getTasks(),
        usersApi.getAll({ is_active: true }),
        companiesApi.getAll()
      ])

      setTasks((tasksRes as any).data)
      setUsers(usersRes.data || [])
      setCompanies(companiesRes.data || [])
    } catch (error) {
      console.error("Failed to fetch data:", error)
      toast.error("Failed to load data")
    } finally {
      setIsLoadingTasks(false)
    }
  }
  console.log({ users })
  const fetchTasks = async () => {
    try {
      const response = await tasksApi.getTasks() as any
      setTasks(response.data)
    } catch (error) {
      console.error("Failed to fetch tasks", error)
    }
  }

  const pendingTasks = tasks.filter((t) => !t.completed)
  const completedTasks = tasks.filter((t) => t.completed)

  const getFilteredTasks = () => {
    let filtered = filterPriority === "Completed" ? completedTasks : pendingTasks

    if (filterPriority !== "All" && filterPriority !== "Completed") {
      filtered = filtered.filter((t) => t.priority === filterPriority)
    }

    return filtered
  }

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.title) return

    try {
      const ownerName = users.find(u => u.id === newTask.assigned_to)?.first_name || 'Unassigned';
      const companyName = companies.find(c => c.id === newTask.company_id)?.name || '';

      if (editingTaskId) {
        await tasksApi.updateTask(editingTaskId, {
          title: newTask.title,
          description: newTask.description,
          priority: newTask.priority as any,
          date: newTask.date,
          assigned_to: newTask.assigned_to,
          company_id: newTask.company_id,
        })
        toast.success("Task updated successfully")
      } else {
        await tasksApi.createTask({
          title: newTask.title,
          description: newTask.description,
          priority: newTask.priority as any,
          date: newTask.date,
          assigned_to: newTask.assigned_to,
          company_id: newTask.company_id,
          owner: ownerName,
          company: companyName
        })
        toast.success("Task created successfully")
      }

      setShowNewTaskModal(false)
      setEditingTaskId(null)
      setNewTask({ title: "", description: "", priority: "Medium", date: "", assigned_to: "", company_id: "" })
      fetchTasks()
    } catch (error) {
      console.error("Failed to save task:", error)
      toast.error("Failed to save task")
    }
  }

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id)
    setNewTask({
      title: task.title,
      description: task.description,
      priority: task.priority,
      date: task.date ? new Date(task.date).toISOString().split('T')[0] : "",
      assigned_to: task.assigned_to || "",
      company_id: task.company_id || "",
    })
    setShowNewTaskModal(true)
  }

  const handleToggleTask = async (id: string, currentStatus: boolean) => {
    try {
      // Optimistic update
      setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !currentStatus } : t)))

      await tasksApi.updateTask(id, { completed: !currentStatus })
    } catch (error) {
      console.error("Failed to update task:", error)
      toast.error("Failed to update task status")
      fetchTasks() // Revert on error
    }
  }

  const handleDeleteTask = async (id: string) => {
    try {
      await tasksApi.deleteTask(id)
      setTasks(tasks.filter((t) => t.id !== id))
      toast.success("Task deleted")
    } catch (error) {
      console.error("Failed to delete task:", error)
      toast.error("Failed to delete task")
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800"
      case "Medium":
        return "bg-yellow-100 text-yellow-800"
      case "Low":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleUpdatePriority = async (id: string, newPriority: "High" | "Medium" | "Low") => {
    try {
      // Optimistic update
      setTasks(tasks.map((t) => (t.id === id ? { ...t, priority: newPriority } : t)))
      await tasksApi.updateTask(id, { priority: newPriority })
      toast.success(`Priority updated to ${newPriority}`, { duration: 1000 })
    } catch (error) {
      console.error("Failed to update priority:", error)
      toast.error("Failed to update priority")
      fetchTasks()
    }
  }

  const filteredTasks = getFilteredTasks()

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Tasks</h1>
            <div className="flex gap-6 mt-2">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Pending</p>
                <p className="text-lg font-bold text-foreground">{pendingTasks.length}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Completed</p>
                <p className="text-lg font-bold text-foreground">{completedTasks.length}</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowNewTaskModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
          >
            <Plus size={18} />
            New Task
          </button>
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2 flex-wrap">
          {["All", "High", "Medium", "Low", "Completed"].map((filter) => (
            <button
              key={filter}
              onClick={() => setFilterPriority(filter as "All" | "High" | "Medium" | "Low" | "Completed")}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors",
                filterPriority === filter ? "bg-blue-600 text-white" : "bg-muted text-foreground hover:bg-muted/80",
              )}
            >
              {filter === "Completed" ? "Show Completed" : filter}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks List */}
      <div className="flex-1 overflow-auto p-6">
        {showSkeleton ? (
          <SkeletonLoader type="contact-row" count={5} />
        ) : isLoadingTasks ? null : (
          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground border-2 border-dashed border-muted rounded-xl">
                No tasks found.
              </div>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={cn(
                    "border border-border rounded-lg p-4 hover:bg-muted/30 transition-colors",
                    task.completed && "bg-muted/50",
                  )}
                >
                  <div className="flex items-start gap-4">
                    {/* Checkbox */}
                    <button
                      onClick={() => handleToggleTask(task.id, task.completed)}
                      className={cn(
                        "mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors flex-shrink-0",
                        task.completed
                          ? "bg-green-500 border-green-500"
                          : "border-muted-foreground hover:border-foreground",
                      )}
                    >
                      {task.completed && <Check size={16} className="text-white" />}
                    </button>

                    {/* Task Content */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3
                            className={cn(
                              "font-semibold transition-colors",
                              task.completed ? "text-muted-foreground line-through" : "text-foreground",
                            )}
                          >
                            {task.title}
                          </h3>
                          <p
                            className={cn(
                              "text-sm mt-1 transition-colors",
                              task.completed ? "text-muted-foreground/50" : "text-muted-foreground",
                            )}
                          >
                            {task.description}
                          </p>
                          <div className="flex items-center gap-3 mt-3 flex-wrap">
                            {task.completed ? (
                              <span
                                className={cn(
                                  "inline-block px-2.5 py-0.5 rounded-full text-xs font-medium opacity-70",
                                  getPriorityColor(task.priority),
                                )}
                              >
                                {task.priority}
                              </span>
                            ) : (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    className={cn(
                                      "inline-block px-2.5 py-0.5 rounded-full text-xs font-medium transition-all hover:ring-2 hover:ring-offset-1 ring-blue-400",
                                      getPriorityColor(task.priority),
                                    )}
                                  >
                                    {task.priority}
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start">
                                  {["High", "Medium", "Low"].map((p) => (
                                    <DropdownMenuItem
                                      key={p}
                                      onClick={() => handleUpdatePriority(task.id, p as any)}
                                      className={cn(
                                        "flex items-center gap-2",
                                        task.priority === p && "bg-muted font-bold"
                                      )}
                                    >
                                      <div className={cn("w-2 h-2 rounded-full",
                                        p === "High" ? "bg-red-500" : p === "Medium" ? "bg-yellow-500" : "bg-blue-500"
                                      )} />
                                      {p}
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">📅 {task.date}</span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">👤 {task.owner}</span>
                            <span className="inline-block px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                              {task.company}
                            </span>
                          </div>
                        </div>

                        {/* Task Actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {!task.completed && (
                            <button
                              onClick={() => handleEditTask(task)}
                              className="text-muted-foreground hover:text-blue-600 transition-colors p-2"
                              title="Edit task"
                            >
                              <Edit2 size={18} />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="text-muted-foreground hover:text-red-600 transition-colors p-2"
                            title="Delete task"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Task Modal (Create/Edit) */}
      {showNewTaskModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-background rounded-lg shadow-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-foreground mb-4">
              {editingTaskId ? "Edit Task" : "Create New Task"}
            </h2>
            <form onSubmit={handleAddTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Task Title</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Description</label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Date</label>
                  <input
                    type="date"
                    value={newTask.date}
                    onChange={(e) => setNewTask({ ...newTask, date: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Owner</label>
                  <select
                    value={newTask.assigned_to}
                    onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Owner</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.first_name} {user.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Company</label>
                  <select
                    value={newTask.company_id}
                    onChange={(e) => setNewTask({ ...newTask, company_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Company</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewTaskModal(false)
                    setEditingTaskId(null)
                    setNewTask({ title: "", description: "", priority: "Medium", date: "", assigned_to: "", company_id: "" })
                  }}
                  className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  {editingTaskId ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
