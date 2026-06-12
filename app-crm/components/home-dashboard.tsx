"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, X, Loader2, Calendar, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useTasks, useUpdateTask } from "@/hooks/queries/use-tasks"
import { useContactStats } from "@/hooks/queries/use-contacts"
import { cn } from "@/lib/utils"

export function HomeDashboard() {
  const [removedWidgets, setRemovedWidgets] = useState<string[]>([])
  const [currentMonth, setCurrentMonth] = useState(new Date(2025, 10)) // November 2025
  
  const { data: tasks = [], isLoading: isLoadingTasks } = useTasks({ status: 'pending', limit: 5 })
  const { data: contactStatsData } = useContactStats()
  const contactStats = contactStatsData || { total_contacts: 0, new_contacts: 0 }
  
  const updateTaskMutation = useUpdateTask()

  const handleMarkDone = (id: string) => {
    updateTaskMutation.mutate({ id, data: { completed: true } })
  }

  const toggleWidget = (widgetId: string) => {
    setRemovedWidgets((prev) => (prev.includes(widgetId) ? prev.filter((id) => id !== widgetId) : [...prev, widgetId]))
  }

  const isWidgetVisible = (widgetId: string) => !removedWidgets.includes(widgetId)

  const getDaysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  const getFirstDayOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay()

  const calendarDays = []
  const firstDay = getFirstDayOfMonth(currentMonth)
  const daysInMonth = getDaysInMonth(currentMonth)
  const prevMonthDays = getDaysInMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))

  // Previous month's trailing days
  for (let i = firstDay - 1; i >= 0; i--) {
    calendarDays.push({ day: prevMonthDays - i, isCurrentMonth: false })
  }

  // Current month's days
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push({ day: i, isCurrentMonth: true })
  }

  // Next month's leading days
  const remainingDays = 42 - calendarDays.length
  for (let i = 1; i <= remainingDays; i++) {
    calendarDays.push({ day: i, isCurrentMonth: false })
  }

  const monthName = currentMonth.toLocaleString("default", { month: "long", year: "numeric" })
  const today = 27

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High": return "bg-destructive/10 text-destructive font-bold border border-destructive/20"
      case "Medium": return "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20"
      case "Low": return "bg-primary/10 text-primary font-bold border border-primary/20"
      default: return "bg-muted text-muted-foreground border border-border"
    }
  }

  return (
    <div className="p-8 bg-background min-h-screen">
      {/* Top Row: Calendar and Planned for Today */}
      {isWidgetVisible("calendar") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Calendar Widget */}
          <Card className="p-6 bg-card border-border">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="p-1 hover:bg-muted rounded text-muted-foreground transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="font-semibold text-foreground">{monthName}</h3>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="p-1 hover:bg-muted rounded text-muted-foreground transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Days of week header */}
            <div className="grid grid-cols-7 gap-2 mb-2">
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
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((dayObj, index) => (
                <button
                  key={index}
                  className={cn(
                    "h-8 text-sm font-medium rounded flex items-center justify-center transition-all",
                    !dayObj.isCurrentMonth ? "text-muted-foreground/30" : "text-foreground",
                    dayObj.isCurrentMonth && dayObj.day === today 
                      ? "bg-primary text-primary-foreground shadow-sm scale-110 z-10" 
                      : "hover:bg-muted"
                  )}
                >
                  {dayObj.day}
                </button>
              ))}
            </div>
          </Card>

          {/* Planned for Today */}
          <div className="lg:col-span-2">
            <Card className="p-6 bg-card border-border h-full flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-semibold text-foreground">Planned for today</h2>
                  <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded-full">{tasks.length}</span>
                </div>
              </div>

              <div className="space-y-4 flex-1 overflow-auto max-h-[400px]">
                {isLoadingTasks ? (
                  <div className="flex items-center justify-center h-40">
                    <Loader2 className="animate-spin text-primary w-8 h-8" />
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-muted-foreground border-2 border-dashed border-border rounded-lg">
                    <CheckCircle2 className="w-8 h-8 mb-2 opacity-50" />
                    <p>No tasks planned for today.</p>
                  </div>
                ) : (
                  tasks.map(task => (
                    <div key={task.id} className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-foreground">{task.title}</h4>
                            <span className={cn("text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider", getPriorityColor(task.priority))}>
                              {task.priority}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-1">{task.description || "No description provided."}</p>

                          <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>{task.date ? new Date(task.date).toLocaleDateString() : 'No date'}</span>
                            </div>
                            {task.customer && (
                              <span className="bg-primary/5 text-primary px-2 py-0.5 rounded border border-primary/10 font-medium">
                                {task.customer}
                              </span>
                            )}
                            {task.owner && (
                              <span>• Assigned to {task.owner}</span>
                            )}
                          </div>
                        </div>
                        <div className="ml-4 flex items-center">
                          <button 
                            onClick={() => handleMarkDone(task.id)}
                            disabled={updateTaskMutation.isPending}
                            className="text-xs border border-border px-2 py-1 rounded hover:bg-muted text-muted-foreground font-medium flex items-center gap-1 transition-colors"
                          >
                            {updateTaskMutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />}
                            Mark Done
                          </button>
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
          <Card className="p-6 bg-card border-border relative">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Your contacts</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("contacts")}
                className="flex items-center gap-2 border-border"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-8">
              <div>
                <p className="text-4xl font-bold text-foreground">{contactStats.total_contacts}</p>
                <p className="text-muted-foreground mt-1">Total contacts</p>
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mt-4 text-primary text-xl">
                  👥
                </div>
              </div>

              <div>
                <p className="text-3xl font-bold text-foreground">{contactStats.new_contacts}</p>
                <p className="text-muted-foreground mt-1">New contacts over the last 30 days</p>
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mt-4 text-emerald-600 dark:text-emerald-400 text-xl">
                  👥
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Your Plan Usage Widget */}
        {isWidgetVisible("planUsage") && (
          <Card className="p-6 bg-card border-border">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Your plan usage</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("planUsage")}
                className="flex items-center gap-2 border-border"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-6">
              {/* Emails */}
              <div>
                <p className="font-semibold text-foreground mb-2">Emails</p>
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div className="bg-primary h-full" style={{ width: "50%" }}></div>
                </div>
                <p className="text-sm text-muted-foreground mt-1">5,264 left out of 10,000 until 07/02/2025</p>
              </div>

              {/* Contacts */}
              <div>
                <p className="font-semibold text-foreground mb-2">Contacts</p>
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div className="bg-primary h-full" style={{ width: "75%" }}></div>
                </div>
                <p className="text-sm text-muted-foreground mt-1">375 left out of 1,500</p>
              </div>

              {/* Prepaid Credits */}
              <div>
                <p className="font-semibold text-foreground mb-2">Prepaid credits</p>
                <p className="text-sm text-muted-foreground">43 credits left</p>
              </div>

              {/* WhatsApp and SMS */}
              <div>
                <p className="font-semibold text-foreground mb-2">WhatsApp and SMS</p>
                <p className="text-sm text-muted-foreground">126 credits left</p>
              </div>

              {/* Webpush */}
              <div>
                <p className="font-semibold text-foreground mb-2">Webpush</p>
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div className="bg-primary h-full" style={{ width: "23%" }}></div>
                </div>
                <p className="text-sm text-muted-foreground mt-1">15,421 left out of 20,000</p>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Third Row: Your Last Campaigns and Workflow Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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

        {/* Your Workflow and Transactional Emails Activity */}
        {isWidgetVisible("workflows") && (
          <Card className="p-6 bg-card border-border">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Your workflow and transactional emails activity</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("workflows")}
                className="flex items-center gap-2 border-border"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-8">
              {/* Main metric */}
              <div>
                <p className="text-5xl font-bold text-foreground">64</p>
                <p className="text-muted-foreground mt-1">Emails sent last 7 days</p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-3xl font-bold text-foreground">100.0%</p>
                  <p className="text-muted-foreground mt-1">Delivered</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-foreground">36.0%</p>
                  <p className="text-muted-foreground mt-1">Estimated openers</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-foreground">2.0%</p>
                  <p className="text-muted-foreground mt-1">Hard bounced</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-foreground">1.0%</p>
                  <p className="text-muted-foreground mt-1">Blocked</p>
                </div>
              </div>

              {/* Decorative element */}
              <div className="flex justify-end">
                <div className="w-24 h-24 rounded-full bg-primary/5 flex items-center justify-center text-3xl opacity-50">
                  📧
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
