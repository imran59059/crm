"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Plus, Trash2, Check, Loader2, Edit2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from "@/hooks/queries/use-tasks"
import { useUsers } from "@/hooks/queries/use-users"
import { useCustomers } from "@/hooks/queries/use-customers"
import { useDelayedLoading } from "@/lib/hooks/use-delayed-loading"
import { useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/constants/query-keys"
import { type Task } from "@/lib/api/tasks"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SkeletonLoader } from "@/components/shared/skeleton-loader"
import { toast } from "sonner"

export function TasksView() {
    const queryClient = useQueryClient()
    const { data: users = [] } = useUsers({ is_active: true })
    const { data: customers = [] } = useCustomers()
    const [filterPriority, setFilterPriority] = useState<"All" | "High" | "Medium" | "Low" | "Completed">("All")
    
    const { data: tasks = [], isLoading: isLoadingTasks } = useTasks()
    const showSkeleton = useDelayedLoading(isLoadingTasks)
    
    const createTaskMutation = useCreateTask()
    const updateTaskMutation = useUpdateTask()
    const deleteTaskMutation = useDeleteTask()

    const [showNewTaskModal, setShowNewTaskModal] = useState(false)
    const [newTask, setNewTask] = useState({
        title: "",
        description: "",
        priority: "Medium",
        date: "",
        assigned_to: "", // ID
        customer_id: "", // ID
    })
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null)

  const pendingTasks = tasks.filter((t: Task) => !t.completed)
  const completedTasks = tasks.filter((t: Task) => t.completed)

  const getFilteredTasks = () => {
    let filtered = filterPriority === "Completed" ? completedTasks : pendingTasks

    if (filterPriority !== "All" && filterPriority !== "Completed") {
      filtered = filtered.filter((t: Task) => t.priority === filterPriority)
    }

    return filtered
  }

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newTask.title) return

        const ownerName = users.find(u => u.id === newTask.assigned_to)?.first_name || 'Unassigned';
        const customerName = customers.find(c => c.id === newTask.customer_id)?.name || '';

        const taskData = {
            title: newTask.title,
            description: newTask.description,
            priority: newTask.priority as any,
            date: newTask.date,
            assigned_to: newTask.assigned_to,
            customer_id: newTask.customer_id,
            owner: ownerName,
            customer: customerName
        }

        if (editingTaskId) {
            updateTaskMutation.mutate({ id: editingTaskId, data: taskData }, {
                onSuccess: () => {
                    setShowNewTaskModal(false)
                    setEditingTaskId(null)
                    setNewTask({ title: "", description: "", priority: "Medium", date: "", assigned_to: "", customer_id: "" })
                }
            })
        } else {
            createTaskMutation.mutate(taskData, {
                onSuccess: () => {
                    setShowNewTaskModal(false)
                    setNewTask({ title: "", description: "", priority: "Medium", date: "", assigned_to: "", customer_id: "" })
                }
            })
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
      customer_id: task.customer_id || "",
    })
    setShowNewTaskModal(true)
  }

    const handleToggleTask = async (id: string, currentStatus: boolean) => {
        updateTaskMutation.mutate({ id, data: { completed: !currentStatus } })
    }

    const handleDeleteTask = async (id: string) => {
        if (!confirm("Are you sure you want to delete this task?")) return
        deleteTaskMutation.mutate(id)
    }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-destructive/10 text-destructive font-bold border border-destructive/20"
      case "Medium":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20"
      case "Low":
        return "bg-primary/10 text-primary font-bold border border-primary/20"
      default:
        return "bg-muted text-muted-foreground border border-border"
    }
  }

    const handleUpdatePriority = async (id: string, newPriority: "High" | "Medium" | "Low") => {
        updateTaskMutation.mutate({ id, data: { priority: newPriority } })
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
            className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 font-medium shadow-md shadow-primary/10"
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
                filterPriority === filter ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/80",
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
              filteredTasks.map((task: Task) => (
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
                          ? "bg-emerald-500 border-emerald-500"
                          : "border-muted-foreground/30 hover:border-primary",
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
                                      "inline-block px-2.5 py-0.5 rounded-full text-xs font-medium transition-all hover:ring-2 hover:ring-offset-1 ring-primary/40",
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
                                        p === "High" ? "bg-destructive" : p === "Medium" ? "bg-amber-500" : "bg-primary"
                                      )} />
                                      {p}
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">📅 {task.date}</span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">👤 {task.owner}</span>
                             <span className="inline-block px-2 py-1 bg-primary/10 text-primary rounded text-xs font-medium border border-primary/20">
                              {task.customer}
                            </span>
                          </div>
                        </div>

                        {/* Task Actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {!task.completed && (
                            <button
                              onClick={() => handleEditTask(task)}
                              className="text-muted-foreground hover:text-primary transition-colors p-2 rounded-md hover:bg-primary/10"
                              title="Edit task"
                            >
                              <Edit2 size={18} />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="text-muted-foreground hover:text-destructive transition-colors p-2 rounded-md hover:bg-destructive/10"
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
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Description</label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Owner</label>
                  <select
                    value={newTask.assigned_to}
                    onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                  <label className="block text-sm font-medium text-foreground mb-2">Customer</label>
                  <select
                    value={newTask.customer_id}
                    onChange={(e) => setNewTask({ ...newTask, customer_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Select Customer</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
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
                    setNewTask({ title: "", description: "", priority: "Medium", date: "", assigned_to: "", customer_id: "" })
                  }}
                  className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTaskMutation.isPending || updateTaskMutation.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  {(createTaskMutation.isPending || updateTaskMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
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
