"use client"

import { useState, useMemo } from "react"
import { ChevronLeft, ChevronRight, X, Loader2, Calendar, CheckCircle2, TrendingUp, Users, Plus, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useTasks, useUpdateTask, useCreateTask } from "@/hooks/queries/use-tasks"
import { useContactStats } from "@/hooks/queries/use-contacts"
import { useUsers } from "@/hooks/queries/use-users"
import { useCustomers } from "@/hooks/queries/use-customers"
import { cn } from "@/lib/utils"
import type { Task } from "@/lib/api/tasks"

export function HomeDashboard() {
  const [removedWidgets, setRemovedWidgets] = useState<string[]>([])
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date())
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [viewMode, setViewMode] = useState<"day" | "week" | "month">("day")

  // Form state for quick task creation
  const [showQuickTaskModal, setShowQuickTaskModal] = useState(false)
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "Medium",
    date: new Date().toISOString().split("T")[0],
    assigned_to: "",
    customer_id: "",
  })

  // Queries
  const { data: allTasks = [], isLoading: isLoadingTasks } = useTasks()
  const { data: contactStatsData } = useContactStats()
  const { data: users = [] } = useUsers({ is_active: true })
  const { data: customers = [] } = useCustomers()

  const contactStats = contactStatsData || { total_contacts: 0, new_contacts: 0 }

  const updateTaskMutation = useUpdateTask()
  const createTaskMutation = useCreateTask()

  const handleMarkDone = (id: string) => {
    updateTaskMutation.mutate({ id, data: { completed: true } })
  }

  const toggleWidget = (widgetId: string) => {
    setRemovedWidgets((prev) => (prev.includes(widgetId) ? prev.filter((id) => id !== widgetId) : [...prev, widgetId]))
  }

  const isWidgetVisible = (widgetId: string) => !removedWidgets.includes(widgetId)

  // Date Formatting Helpers
  const formatYYYYMMDD = (d: Date) => {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    )
  }

  const todayDate = new Date()

  // Map tasks by YYYY-MM-DD
  const tasksByDateMap = useMemo(() => {
    const map: Record<string, Task[]> = {}
    allTasks.forEach((t: Task) => {
      if (t.date) {
        const taskDateStr = t.date.split("T")[0]
        if (!map[taskDateStr]) map[taskDateStr] = []
        map[taskDateStr].push(t)
      }
    })
    return map
  }, [allTasks])

  // Calendar Grid Calculation
  const getDaysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  const getFirstDayOfMonth = (date: Date) => {
    // 0 = Sun, 1 = Mon ... 6 = Sat -> convert to Mon = 0
    const day = new Date(date.getFullYear(), date.getMonth(), 1).getDay()
    return (day + 6) % 7
  }

  const daysInMonth = getDaysInMonth(currentMonth)
  const firstDay = getFirstDayOfMonth(currentMonth)
  const prevMonthDays = getDaysInMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))

  const calendarDays: Array<{ dateObj: Date; day: number; isCurrentMonth: boolean }> = []

  // Previous month's trailing days
  for (let i = firstDay - 1; i >= 0; i--) {
    const dateObj = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, prevMonthDays - i)
    calendarDays.push({ dateObj, day: prevMonthDays - i, isCurrentMonth: false })
  }

  // Current month's days
  for (let i = 1; i <= daysInMonth; i++) {
    const dateObj = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i)
    calendarDays.push({ dateObj, day: i, isCurrentMonth: true })
  }

  // Next month's leading days
  const remainingDays = 42 - calendarDays.length
  for (let i = 1; i <= remainingDays; i++) {
    const dateObj = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, i)
    calendarDays.push({ dateObj, day: i, isCurrentMonth: false })
  }

  const monthName = currentMonth.toLocaleString("default", { month: "long", year: "numeric" })

  // Week Range Calculation (Monday to Sunday)
  const getWeekRange = (date: Date) => {
    const start = new Date(date)
    const day = start.getDay()
    const diffToMon = (day + 6) % 7
    start.setDate(start.getDate() - diffToMon)
    start.setHours(0, 0, 0, 0)

    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    end.setHours(23, 59, 59, 999)

    return { start, end }
  }

  // Filter tasks based on viewMode (day, week, month)
  const displayedTasks = useMemo(() => {
    return allTasks.filter((t: Task) => {
      if (!t.date) return false
      const taskDateObj = new Date(t.date)

      if (viewMode === "day") {
        const selectedDateStr = formatYYYYMMDD(selectedDate)
        return t.date.split("T")[0] === selectedDateStr
      }

      if (viewMode === "week") {
        const { start, end } = getWeekRange(selectedDate)
        return taskDateObj >= start && taskDateObj <= end
      }

      if (viewMode === "month") {
        return (
          taskDateObj.getFullYear() === currentMonth.getFullYear() &&
          taskDateObj.getMonth() === currentMonth.getMonth()
        )
      }

      return false
    })
  }, [allTasks, viewMode, selectedDate, currentMonth])

  const getTitleLabel = () => {
    if (viewMode === "day") {
      return isSameDay(selectedDate, todayDate)
        ? "Planned for Today"
        : `Planned for ${selectedDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}`
    }
    if (viewMode === "week") {
      const { start, end } = getWeekRange(selectedDate)
      return `Planned for Week (${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${end.toLocaleDateString("en-US", { month: "short", day: "numeric" })})`
    }
    if (viewMode === "month") {
      return `Planned for ${currentMonth.toLocaleString("default", { month: "long", year: "numeric" })}`
    }
    return "Planned Tasks"
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High": return "bg-destructive/10 text-destructive font-bold border border-destructive/20"
      case "Medium": return "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20"
      case "Low": return "bg-primary/10 text-primary font-bold border border-primary/20"
      default: return "bg-muted text-muted-foreground border border-border"
    }
  }

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.title) return

    const ownerName = users.find((u) => u.id === newTask.assigned_to)?.first_name || "Unassigned"
    const customerName = customers.find((c) => c.id === newTask.customer_id)?.name || ""

    createTaskMutation.mutate(
      {
        title: newTask.title,
        description: newTask.description,
        priority: newTask.priority as any,
        date: newTask.date,
        assigned_to: newTask.assigned_to,
        customer_id: newTask.customer_id,
        owner: ownerName,
        customer: customerName,
      },
      {
        onSuccess: () => {
          setShowQuickTaskModal(false)
          setNewTask({
            title: "",
            description: "",
            priority: "Medium",
            date: formatYYYYMMDD(selectedDate),
            assigned_to: "",
            customer_id: "",
          })
        },
      }
    )
  }

  return (
    <div className="p-8 bg-background min-h-screen">
      {/* Top Row: Calendar and Planned for Selected Date */}
      {isWidgetVisible("calendar") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Calendar Widget */}
          <Card className="p-6 bg-card border-border">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                className="p-1 hover:bg-muted rounded text-muted-foreground transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1">
                <select
                  value={currentMonth.getMonth()}
                  onChange={(e) =>
                    setCurrentMonth(new Date(currentMonth.getFullYear(), parseInt(e.target.value), 1))
                  }
                  className="bg-transparent font-semibold text-sm text-foreground hover:bg-muted/50 rounded px-1.5 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary/20 border-none"
                >
                  {[
                    "January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"
                  ].map((m, idx) => (
                    <option key={m} value={idx} className="bg-card text-foreground font-normal">
                      {m}
                    </option>
                  ))}
                </select>

                <select
                  value={currentMonth.getFullYear()}
                  onChange={(e) =>
                    setCurrentMonth(new Date(parseInt(e.target.value), currentMonth.getMonth(), 1))
                  }
                  className="bg-transparent font-semibold text-sm text-foreground hover:bg-muted/50 rounded px-1.5 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary/20 border-none"
                >
                  {Array.from({ length: 11 }, (_, i) => todayDate.getFullYear() - 5 + i).map((yr) => (
                    <option key={yr} value={yr} className="bg-card text-foreground font-normal">
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                className="p-1 hover:bg-muted rounded text-muted-foreground transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Days of week header */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <div
                  key={day}
                  className="text-center text-xs font-semibold text-muted-foreground h-8 flex items-center justify-center"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar days */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((dayObj, index) => {
                const dayStr = formatYYYYMMDD(dayObj.dateObj)
                const dayTasks = tasksByDateMap[dayStr] || []
                const pendingTasksForDay = dayTasks.filter((t: Task) => !t.completed)
                const hasHigh = pendingTasksForDay.some((t: Task) => t.priority === "High")
                const hasMedium = pendingTasksForDay.some((t: Task) => t.priority === "Medium")
                const hasLow = pendingTasksForDay.some((t: Task) => t.priority === "Low")
                const hasCompletedOnly = dayTasks.length > 0 && pendingTasksForDay.length === 0

                const isSelected = isSameDay(dayObj.dateObj, selectedDate)
                const isTodayDay = isSameDay(dayObj.dateObj, todayDate)

                return (
                  <button
                    key={index}
                    onClick={() => {
                      setSelectedDate(dayObj.dateObj)
                      if (!dayObj.isCurrentMonth) {
                        setCurrentMonth(new Date(dayObj.dateObj.getFullYear(), dayObj.dateObj.getMonth(), 1))
                      }
                    }}
                    className={cn(
                      "h-10 text-sm font-medium rounded flex flex-col items-center justify-center relative transition-all group",
                      !dayObj.isCurrentMonth ? "text-muted-foreground/30" : "text-foreground",
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-md font-bold scale-105 z-10"
                        : isTodayDay
                        ? "border-2 border-primary text-primary font-bold bg-primary/5 hover:bg-muted"
                        : "hover:bg-muted"
                    )}
                  >
                    <span>{dayObj.day}</span>

                    {/* Priority Dots */}
                    <div className="flex gap-0.5 items-center justify-center h-1.5 mt-0.5">
                      {hasHigh && (
                        <span
                          className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            isSelected ? "bg-white" : "bg-destructive"
                          )}
                          title="High priority task"
                        />
                      )}
                      {hasMedium && (
                        <span
                          className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            isSelected ? "bg-amber-200" : "bg-amber-500"
                          )}
                          title="Medium priority task"
                        />
                      )}
                      {hasLow && (
                        <span
                          className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            isSelected ? "bg-primary-foreground/80" : "bg-primary"
                          )}
                          title="Low priority task"
                        />
                      )}
                      {hasCompletedOnly && (
                        <span
                          className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            isSelected ? "bg-emerald-200" : "bg-emerald-500"
                          )}
                          title="Completed tasks"
                        />
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Priority Legend */}
            <div className="flex items-center justify-around mt-4 pt-3 border-t border-border text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-destructive inline-block" /> High
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Medium
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-primary inline-block" /> Low
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Done
              </span>
            </div>
          </Card>

          {/* Planned for Selected Date / Week / Month */}
          <div className="lg:col-span-2">
            <Card className="p-6 bg-card border-border h-full flex flex-col">
              <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-primary" />
                    {getTitleLabel()}
                  </h2>
                  <span className="bg-primary/10 text-primary text-xs font-bold px-2.5 py-0.5 rounded-full">
                    {displayedTasks.length}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* View Mode Toggle Buttons */}
                  <div className="flex items-center bg-muted/60 p-1 rounded-lg border border-border">
                    {(["day", "week", "month"] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setViewMode(mode)}
                        className={cn(
                          "px-2.5 py-1 text-xs font-semibold rounded-md capitalize transition-all",
                          viewMode === mode
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>

                  {!isSameDay(selectedDate, todayDate) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedDate(new Date())
                        setCurrentMonth(new Date())
                      }}
                      className="text-xs text-muted-foreground hover:text-foreground border-border"
                    >
                      Today
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => {
                      setNewTask({
                        title: "",
                        description: "",
                        priority: "Medium",
                        date: formatYYYYMMDD(selectedDate),
                        assigned_to: "",
                        customer_id: "",
                      })
                      setShowQuickTaskModal(true)
                    }}
                    className="flex items-center gap-1.5 text-xs font-medium"
                  >
                    <Plus className="w-4 h-4" /> Add Task
                  </Button>
                </div>
              </div>

              <div className="space-y-4 flex-1 overflow-auto max-h-[400px]">
                {isLoadingTasks ? (
                  <div className="flex items-center justify-center h-40">
                    <Loader2 className="animate-spin text-primary w-8 h-8" />
                  </div>
                ) : displayedTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-muted-foreground border-2 border-dashed border-border rounded-lg p-6">
                    <CheckCircle2 className="w-10 h-10 mb-2 opacity-40 text-primary" />
                    <p className="font-medium text-foreground">No tasks planned for this period.</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">Click below to schedule a new task</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setNewTask({
                          title: "",
                          description: "",
                          priority: "Medium",
                          date: formatYYYYMMDD(selectedDate),
                          assigned_to: "",
                          customer_id: "",
                        })
                        setShowQuickTaskModal(true)
                      }}
                      className="text-xs flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Schedule Task
                    </Button>
                  </div>
                ) : (
                  displayedTasks.map((task: Task) => (
                    <div
                      key={task.id}
                      className={cn(
                        "border border-border rounded-lg p-4 transition-colors",
                        task.completed ? "bg-muted/50" : "hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4
                              className={cn(
                                "font-semibold text-foreground",
                                task.completed && "line-through text-muted-foreground"
                              )}
                            >
                              {task.title}
                            </h4>
                            <span
                              className={cn(
                                "text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider",
                                getPriorityColor(task.priority)
                              )}
                            >
                              {task.priority}
                            </span>
                          </div>
                          <p
                            className={cn(
                              "text-sm line-clamp-2",
                              task.completed ? "text-muted-foreground/60" : "text-muted-foreground"
                            )}
                          >
                            {task.description || "No description provided."}
                          </p>

                          <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground flex-wrap">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{task.date ? new Date(task.date).toLocaleDateString() : "No date"}</span>
                            </div>
                            {task.customer && (
                              <span className="bg-primary/5 text-primary px-2 py-0.5 rounded border border-primary/10 font-medium">
                                {task.customer}
                              </span>
                            )}
                            {task.owner && <span>• Assigned to {task.owner}</span>}
                          </div>
                        </div>

                        <div className="ml-4 flex items-center">
                          {!task.completed ? (
                            <button
                              onClick={() => handleMarkDone(task.id)}
                              disabled={updateTaskMutation.isPending}
                              className="text-xs border border-border px-2.5 py-1.5 rounded-md hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-600 text-muted-foreground font-medium flex items-center gap-1 transition-colors"
                            >
                              {updateTaskMutation.isPending ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              )}
                              Mark Done
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md flex items-center gap-1">
                              ✓ Completed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Second Row: Your Contacts and Your Plan Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Your Contacts Widget */}
        {isWidgetVisible("contacts") && (
          <Card className="p-6 self-start">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold">Contacts Overview</h2>
                <p className="text-sm text-muted-foreground">Contact statistics and growth</p>
              </div>

              <Button variant="ghost" size="icon" onClick={() => toggleWidget("contacts")}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid gap-4">
              <div className="rounded-xl border p-4 bg-muted/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Contacts</p>
                    <p className="text-3xl font-bold mt-1">{contactStats.total_contacts}</p>
                  </div>

                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border p-4 bg-muted/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">New Contacts</p>
                    <p className="text-3xl font-bold mt-1">{contactStats.new_contacts}</p>
                    <p className="text-xs text-emerald-600 mt-1">Last 30 days</p>
                  </div>

                  <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-emerald-600" />
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Your Last Campaigns Widget */}
        {isWidgetVisible("campaigns") && (
          <Card className="p-6 bg-card border-border">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Your last campaigns</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("campaigns")}
                className="flex items-center gap-2 border-border"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-4">
              {/* Campaign 1 */}
              <div className="border border-border rounded-lg p-4 bg-muted/30">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-foreground">The Green Gazette (September)</h4>
                    <p className="text-sm text-muted-foreground mt-1">#81652734 • Sent on Sep 21, 2024</p>
                    <div className="flex gap-2 mt-2">
                      <span className="inline-block px-2 py-1 bg-green-500/10 text-green-600 dark:text-green-400 text-xs rounded font-medium">
                        Sent
                      </span>
                      <span className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs rounded font-medium">
                        Email
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-foreground">
                    <div>0%</div>
                    <p className="text-xs text-muted-foreground font-normal">Open rate</p>
                    <div className="mt-2">0%</div>
                    <p className="text-xs text-muted-foreground font-normal">Click rate</p>
                    <div className="mt-2">₹1.00</div>
                    <p className="text-xs text-muted-foreground font-normal">Conversions</p>
                  </div>
                </div>
              </div>

              {/* Campaign 2 */}
              <div className="border border-border rounded-lg p-4 bg-muted/30">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-foreground">New Sprouts: Fiddle Leaf Fig</h4>
                    <p className="text-sm text-muted-foreground mt-1">#37248815 • Sent on Sep 8, 2024</p>
                    <div className="flex gap-2 mt-2">
                      <span className="inline-block px-2 py-1 bg-green-500/10 text-green-600 dark:text-green-400 text-xs rounded font-medium">
                        Sent
                      </span>
                      <span className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs rounded font-medium">
                        Email
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-foreground">
                    <div>0%</div>
                    <p className="text-xs text-muted-foreground font-normal">Open rate</p>
                    <div className="mt-2">0%</div>
                    <p className="text-xs text-muted-foreground font-normal">Click rate</p>
                    <div className="mt-2">₹1.00</div>
                    <p className="text-xs text-muted-foreground font-normal">Conversions</p>
                  </div>
                </div>
              </div>

              {/* Campaign 3 */}
              <div className="border border-border rounded-lg p-4 bg-muted/30">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-foreground">The Green Gazette (August)</h4>
                    <p className="text-sm text-muted-foreground mt-1">#18453726 • Sent on Aug 21, 2024</p>
                    <div className="flex gap-2 mt-2">
                      <span className="inline-block px-2 py-1 bg-green-500/10 text-green-600 dark:text-green-400 text-xs rounded font-medium">
                        Sent
                      </span>
                      <span className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs rounded font-medium">
                        Email
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-foreground">
                    <div>0%</div>
                    <p className="text-xs text-muted-foreground font-normal">Open rate</p>
                    <div className="mt-2">0%</div>
                    <p className="text-xs text-muted-foreground font-normal">Click rate</p>
                    <div className="mt-2">₹1.00</div>
                    <p className="text-xs text-muted-foreground font-normal">Conversions</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Quick Task Creation Modal */}
      {showQuickTaskModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl shadow-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">Create Task for {selectedDate.toLocaleDateString()}</h3>
              <button
                onClick={() => setShowQuickTaskModal(false)}
                className="p-1 hover:bg-muted rounded text-muted-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickAddTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="Task title..."
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea
                  placeholder="Task details..."
                  rows={2}
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Scheduled Date</label>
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
                  <label className="block text-sm font-medium text-foreground mb-1">Assignee</label>
                  <select
                    value={newTask.assigned_to}
                    onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                  >
                    <option value="">Select Assignee</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.first_name} {user.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Customer</label>
                  <select
                    value={newTask.customer_id}
                    onChange={(e) => setNewTask({ ...newTask, customer_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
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

              <div className="flex gap-3 justify-end pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowQuickTaskModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createTaskMutation.isPending}
                  className="flex items-center gap-1.5"
                >
                  {createTaskMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
