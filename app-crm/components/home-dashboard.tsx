"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, X, Loader2, Calendar, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { tasksApi, type Task } from "@/lib/api/tasks"
import { contactsApi } from "@/lib/api/contacts"
import { cn } from "@/lib/utils"

export function HomeDashboard() {
  const [removedWidgets, setRemovedWidgets] = useState<string[]>([])
  const [currentMonth, setCurrentMonth] = useState(new Date(2025, 10)) // November 2025
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoadingTasks, setIsLoadingTasks] = useState(true)
  const [contactStats, setContactStats] = useState({ total: 0, new: 0 })

  useEffect(() => {
    fetchTasks()
    fetchContactStats()
  }, [])

  const fetchTasks = async () => {
    try {
      setIsLoadingTasks(true)
      const response = await tasksApi.getTasks({ status: 'pending', limit: 5 }) as any
      setTasks(response.data)
    } catch (error) {
      console.error("Failed to fetch dashboard tasks:", error)
    } finally {
      setIsLoadingTasks(false)
    }
  }

  const fetchContactStats = async () => {
    try {
      const response = await contactsApi.getStats() as any
      setContactStats({
        total: response.data.total_contacts,
        new: response.data.new_contacts
      })
    } catch (error) {
      console.error("Failed to fetch contact stats:", error)
    }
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
      case "High": return "bg-red-100 text-red-700"
      case "Medium": return "bg-yellow-100 text-yellow-700"
      case "Low": return "bg-blue-100 text-blue-700"
      default: return "bg-gray-100 text-gray-700"
    }
  }

  return (
    <div className="p-8 bg-background min-h-screen">
      {/* Top Row: Calendar and Planned for Today */}
      {isWidgetVisible("calendar") && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Calendar Widget */}
          <Card className="p-6 bg-white border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="font-semibold text-gray-900">{monthName}</h3>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Days of week header */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <div
                  key={day}
                  className="text-center text-xs font-semibold text-gray-600 h-8 flex items-center justify-center"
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
                  className={`h-8 text-sm font-medium rounded flex items-center justify-center transition-colors
                    ${!dayObj.isCurrentMonth ? "text-gray-400" : "text-gray-900"}
                    ${dayObj.isCurrentMonth && dayObj.day === today ? "bg-blue-500 text-white" : "hover:bg-gray-100"}
                  `}
                >
                  {dayObj.day}
                </button>
              ))}
            </div>
          </Card>

          {/* Planned for Today */}
          <div className="lg:col-span-2">
            <Card className="p-6 bg-white border border-gray-200 h-full flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-semibold text-gray-900">Planned for today</h2>
                  <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">{tasks.length}</span>
                </div>
              </div>

              <div className="space-y-4 flex-1 overflow-auto max-h-[400px]">
                {isLoadingTasks ? (
                  <div className="flex items-center justify-center h-40">
                    <Loader2 className="animate-spin text-blue-600 w-8 h-8" />
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-gray-400 border-2 border-dashed rounded-lg">
                    <CheckCircle2 className="w-8 h-8 mb-2 opacity-50" />
                    <p>No tasks planned for today.</p>
                  </div>
                ) : (
                  tasks.map(task => (
                    <div key={task.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-900">{task.title}</h4>
                            <span className={cn("text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider", getPriorityColor(task.priority))}>
                              {task.priority}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 line-clamp-1">{task.description || "No description provided."}</p>

                          <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>{task.date ? new Date(task.date).toLocaleDateString() : 'No date'}</span>
                            </div>
                            {task.company && (
                              <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 font-medium">
                                {task.company}
                              </span>
                            )}
                            {task.owner && (
                              <span>• Assigned to {task.owner}</span>
                            )}
                          </div>
                        </div>
                        <div className="ml-4 flex items-center">
                          <button className="text-xs border px-2 py-1 rounded hover:bg-gray-100 text-gray-600 font-medium">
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
          <Card className="p-6 bg-white border border-gray-200 relative">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Your contacts</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("contacts")}
                className="flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-8">
              <div>
                <p className="text-4xl font-bold text-gray-900">{contactStats.total}</p>
                <p className="text-gray-600 mt-1">Total contacts</p>
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mt-4 text-blue-600">
                  👥
                </div>
              </div>

              <div>
                <p className="text-3xl font-bold text-gray-900">{contactStats.new}</p>
                <p className="text-gray-600 mt-1">New contacts over the last 30 days</p>
                <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mt-4 text-teal-600">
                  👥
                </div>
              </div>

              {/* <Button variant="link" className="p-0 text-blue-600 font-semibold" asChild>
                <a href="/contacts">Go to Contacts</a>
              </Button> */}
            </div>
          </Card>
        )}

        {/* Your Plan Usage Widget */}
        {isWidgetVisible("planUsage") && (
          <Card className="p-6 bg-white border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Your plan usage</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("planUsage")}
                className="flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-6">
              {/* Emails */}
              <div>
                <p className="font-semibold text-gray-900 mb-2">Emails</p>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div className="bg-blue-500 h-full" style={{ width: "50%" }}></div>
                </div>
                <p className="text-sm text-gray-600 mt-1">5,264 left out of 10,000 until 07/02/2025</p>
              </div>

              {/* Contacts */}
              <div>
                <p className="font-semibold text-gray-900 mb-2">Contacts</p>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div className="bg-blue-500 h-full" style={{ width: "75%" }}></div>
                </div>
                <p className="text-sm text-gray-600 mt-1">375 left out of 1,500</p>
              </div>

              {/* Prepaid Credits */}
              <div>
                <p className="font-semibold text-gray-900 mb-2">Prepaid credits</p>
                <p className="text-sm text-gray-600">43 credits left</p>
              </div>

              {/* WhatsApp and SMS */}
              <div>
                <p className="font-semibold text-gray-900 mb-2">WhatsApp and SMS</p>
                <p className="text-sm text-gray-600">126 credits left</p>
              </div>

              {/* Webpush */}
              <div>
                <p className="font-semibold text-gray-900 mb-2">Webpush</p>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div className="bg-blue-500 h-full" style={{ width: "23%" }}></div>
                </div>
                <p className="text-sm text-gray-600 mt-1">15,421 left out of 20,000</p>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Third Row: Your Last Campaigns and Automation Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Your Last Campaigns Widget */}
        {isWidgetVisible("campaigns") && (
          <Card className="p-6 bg-white border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Your last campaigns</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("campaigns")}
                className="flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-4">
              {/* Campaign 1 */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-gray-900">The Green Gazette (September)</h4>
                    <p className="text-sm text-gray-600 mt-1">#81652734 • Sent on Sep 21, 2024</p>
                    <div className="flex gap-2 mt-2">
                      <span className="inline-block px-2 py-1 bg-green-100 text-green-700 text-xs rounded font-medium">
                        Sent
                      </span>
                      <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded font-medium">
                        Email
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-gray-900">
                    <div>0%</div>
                    <p className="text-xs text-gray-600 font-normal">Open rate</p>
                    <div className="mt-2">0%</div>
                    <p className="text-xs text-gray-600 font-normal">Click rate</p>
                    <div className="mt-2">₹1.00</div>
                    <p className="text-xs text-gray-600 font-normal">Conversions</p>
                  </div>
                </div>
              </div>

              {/* Campaign 2 */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-gray-900">New Sprouts: Fiddle Leaf Fig</h4>
                    <p className="text-sm text-gray-600 mt-1">#37248815 • Sent on Sep 8, 2024</p>
                    <div className="flex gap-2 mt-2">
                      <span className="inline-block px-2 py-1 bg-green-100 text-green-700 text-xs rounded font-medium">
                        Sent
                      </span>
                      <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded font-medium">
                        Email
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-gray-900">
                    <div>0%</div>
                    <p className="text-xs text-gray-600 font-normal">Open rate</p>
                    <div className="mt-2">0%</div>
                    <p className="text-xs text-gray-600 font-normal">Click rate</p>
                    <div className="mt-2">₹1.00</div>
                    <p className="text-xs text-gray-600 font-normal">Conversions</p>
                  </div>
                </div>
              </div>

              {/* Campaign 3 */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-gray-900">The Green Gazette (August)</h4>
                    <p className="text-sm text-gray-600 mt-1">#18453726 • Sent on Aug 21, 2024</p>
                    <div className="flex gap-2 mt-2">
                      <span className="inline-block px-2 py-1 bg-green-100 text-green-700 text-xs rounded font-medium">
                        Sent
                      </span>
                      <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded font-medium">
                        Email
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-sm font-semibold text-gray-900">
                    <div>0%</div>
                    <p className="text-xs text-gray-600 font-normal">Open rate</p>
                    <div className="mt-2">0%</div>
                    <p className="text-xs text-gray-600 font-normal">Click rate</p>
                    <div className="mt-2">₹1.00</div>
                    <p className="text-xs text-gray-600 font-normal">Conversions</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Your Automation and Transactional Emails Activity */}
        {isWidgetVisible("automation") && (
          <Card className="p-6 bg-white border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Your automation and transactional emails activity</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleWidget("automation")}
                className="flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Remove widget
              </Button>
            </div>

            <div className="space-y-8">
              {/* Main metric */}
              <div>
                <p className="text-5xl font-bold text-gray-900">64</p>
                <p className="text-gray-600 mt-1">Emails sent last 7 days</p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-3xl font-bold text-gray-900">100.0%</p>
                  <p className="text-gray-600 mt-1">Delivered</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">36.0%</p>
                  <p className="text-gray-600 mt-1">Estimated openers</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">2.0%</p>
                  <p className="text-gray-600 mt-1">Hard bounced</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-gray-900">1.0%</p>
                  <p className="text-gray-600 mt-1">Blocked</p>
                </div>
              </div>

              {/* Decorative element */}
              <div className="flex justify-end">
                <div className="w-24 h-24 rounded-full bg-blue-50 flex items-center justify-center text-3xl opacity-50">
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
