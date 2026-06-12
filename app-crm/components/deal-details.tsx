"use client"

import type { Deal } from "@/lib/api/deals"
import { useDeal } from "@/hooks/queries/use-deals"
import { useState } from "react"
import { Loader2 } from "lucide-react"
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  CheckCircle,
  Phone,
  MoreHorizontal,
  Calendar,
  Users,
  Building,
  PhoneIcon,
  MailIcon,
  Copy,
  X,
  Plus,
  Briefcase,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface DealDetailsProps {
  deal: Deal | null
  dealIndex: number
  totalDeals: number
  allDeals: Deal[]
  onClose: () => void
  onNavigatePrevious: () => void
  onNavigateNext: () => void
  onDealChange?: (deal: Deal) => void
  isEmbedded?: boolean
}

interface Task {
  id: string
  title: string
  type: "demo" | "email" | "call" | "todo"
  date: string
  time?: string
  status: "pending" | "done"
  notes?: string
}

interface HistoryEvent {
  id: string
  type: "task" | "note" | "call" | "email"
  title: string
  date: string
  time: string
  description?: string
  icon: string
}

export function DealDetails({
  deal: initialDeal,
  dealIndex,
  totalDeals,
  allDeals,
  onClose,
  onNavigatePrevious,
  onNavigateNext,
  onDealChange,
  isEmbedded = false
}: DealDetailsProps) {
  const { data: fetchedDeal, isLoading } = useDeal(initialDeal?.id || "")
  const deal = fetchedDeal || initialDeal

  const [activeTab, setActiveTab] = useState("overview")
  const [expandedSections, setExpandedSections] = useState({
    information: true,
    customers: true,
    contacts: true,
  })
  const [tasks, setTasks] = useState<Task[]>([
    {
      id: "1",
      title: "Demo",
      type: "demo",
      date: "17/09/2022",
      time: "10:30 to 11:00 AM",
      status: "pending",
      notes: "Product demo with key stakeholders",
    },
    { id: "2", title: "Send email", type: "email", date: "17/09/2022", status: "pending" },
  ])
  const [showAddTask, setShowAddTask] = useState(false)
  const [newTask, setNewTask] = useState<{ title: string; type: Task["type"]; date: string }>({
    title: "",
    type: "todo",
    date: ""
  })

  if (!deal) return null

  const history: HistoryEvent[] = [
    {
      id: "1",
      type: "task",
      title: "Task marked as done",
      date: "Mar 16 2021",
      time: "11:25AM",
      description: "Demo presentation",
      icon: "✓",
    },
    {
      id: "2",
      type: "task",
      title: "Follow-up: To do",
      date: "17/09/2022",
      time: "10:00 AM",
      description: "Schedule next meeting",
      icon: "📋",
    },
  ]

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  const handleAddTask = () => {
    if (newTask.title && newTask.date) {
      const task: Task = {
        id: Date.now().toString(),
        title: newTask.title,
        type: newTask.type as Task["type"],
        date: newTask.date,
        status: "pending",
      }
      setTasks([...tasks, task])
      setNewTask({ title: "", type: "todo", date: "" })
      setShowAddTask(false)
    }
  }

  const handleCompleteTask = (id: string) => {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, status: "done" } : task)))
  }

  const handlePhoneClick = (contact: string) => {
    alert(`Initiating call to ${contact}`)
  }

  const handleEmailClick = (contact: string) => {
    alert(`Opening email composer for ${contact}`)
  }

  const stageLabel = "3/12 - In negotiation"
  const stageDays = 4
  const totalDays = 14

  return (
    <div className={cn(
      "bg-background flex flex-col overflow-hidden",
      isEmbedded ? "w-full h-full" : "fixed inset-0 z-50 flex items-center justify-end bg-black/50"
    )}>
      <div className={cn(
        "bg-background flex flex-col overflow-hidden",
        isEmbedded ? "w-full" : "w-full max-w-7xl h-full shadow-2xl"
      )}>
        {/* Header - Only show if not embedded */}
        {!isEmbedded && (
          <div className="border-b border-border px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={onClose} className="p-1 hover:bg-accent rounded transition-colors">
                <ChevronLeft size={20} className="text-foreground" />
              </button>
                <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center text-xs font-bold text-white">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "$"}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-foreground">{deal.title}</h1>
                  <p className="text-sm text-muted-foreground">Last activity: {deal.updated_at ? new Date(deal.updated_at).toLocaleDateString() : "3 days ago"}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {dealIndex + 1} of {totalDeals}
              </span>
              <button onClick={onNavigatePrevious} className="p-2 hover:bg-accent rounded transition-colors">
                <ChevronLeft size={20} />
              </button>
              <button onClick={onNavigateNext} className="p-2 hover:bg-accent rounded transition-colors">
                <ChevronRight size={20} />
              </button>
              <button
                onClick={() => handleEmailClick(deal.title)}
                className="p-2 hover:bg-accent rounded transition-colors"
                title="Send email"
              >
                <Mail size={20} />
              </button>
              <button className="p-2 hover:bg-accent rounded transition-colors" title="Mark complete">
                <CheckCircle size={20} />
              </button>
              <button className="p-2 hover:bg-accent rounded transition-colors" title="Make call">
                <Phone size={20} />
              </button>
              <button className="p-2 hover:bg-accent rounded transition-colors">
                <MoreHorizontal size={20} />
              </button>
            </div>
          </div>
        )}

        {/* Navigation for embedded mode */}
        {isEmbedded && (
          <div className="flex items-center justify-between px-8 py-4 bg-muted/30 border-b border-border">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Briefcase size={20} />}
               </div>
               <div>
                  <h2 className="text-lg font-bold text-foreground leading-tight">{deal.title}</h2>
                  <p className="text-xs text-muted-foreground font-medium">Pipeline: {deal.pipeline_name || "Sales pipeline"}</p>
               </div>
            </div>
            <div className="flex items-center gap-1.5 p-1 bg-background rounded-xl border border-border shadow-sm">
                <button 
                  onClick={onNavigatePrevious}
                  className="p-2 hover:bg-muted rounded-lg transition-all active:scale-95 disabled:opacity-30"
                  disabled={dealIndex === 0}
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="h-4 w-[1px] bg-border mx-1" />
                <span className="text-xs font-bold px-2 text-muted-foreground min-w-[60px] text-center">
                  {dealIndex + 1} / {totalDeals}
                </span>
                <div className="h-4 w-[1px] bg-border mx-1" />
                <button 
                   onClick={onNavigateNext}
                   className="p-2 hover:bg-muted rounded-lg transition-all active:scale-95 disabled:opacity-30"
                   disabled={dealIndex === totalDeals - 1}
                >
                  <ChevronRight size={18} />
                </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-border px-8 flex gap-8">
          {["overview", "history", "lists"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-1 font-medium transition-colors border-b-2 ${
                activeTab === tab
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === "lists" && " 1"}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {activeTab === "overview" && (
            <div className="grid grid-cols-4 gap-6 p-8">
              {/* Left Column */}
              <div className="col-span-1 space-y-4">
                {/* Information Section */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <button
                    onClick={() => toggleSection("information")}
                    className="flex items-center justify-between w-full mb-4"
                  >
                    <h3 className="font-bold text-foreground">Informations</h3>
                    <svg
                      className="w-5 h-5 transition-transform"
                      style={{ transform: expandedSections.information ? "rotate(0)" : "rotate(-90deg)" }}
                    >
                      <path stroke="currentColor" strokeWidth="2" fill="none" d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  {expandedSections.information && (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-muted-foreground font-medium mb-1">Amount</p>
                        <p className="text-2xl font-bold text-foreground">${(deal.amount / 1000).toFixed(0)}K</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium mb-1">Pipeline</p>
                        <p className="text-foreground">{deal.pipeline_name || "Sales pipeline"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-medium mb-1">Stage</p>
                        <p className="text-foreground">{deal.stageName || "Initial Stage"}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Associated Customers */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <button
                    onClick={() => toggleSection("customers")}
                    className="flex items-center justify-between w-full mb-4"
                  >
                    <h3 className="font-bold text-foreground">Associated customers (1)</h3>
                    <Building size={18} className="text-muted-foreground" />
                  </button>
                  {expandedSections.customers && (
                    <div className="space-y-2 bg-slate-50 dark:bg-slate-900/30 p-3 rounded-lg">
                      <div className="flex items-center gap-2 px-3 py-2 bg-background rounded-full border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                        <Building size={16} />
                        <span className="text-sm font-medium flex-1">{deal.customer}</span>
                        <button
                          onClick={() => handlePhoneClick(deal.customer)}
                          className="p-1 hover:bg-primary/10 rounded transition-colors"
                          title="Call"
                        >
                          <PhoneIcon size={14} />
                        </button>
                        <button
                          onClick={() => handleEmailClick(deal.customer)}
                          className="p-1 hover:bg-primary/10 rounded transition-colors"
                          title="Email"
                        >
                          <MailIcon size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Associated Contacts */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <button
                    onClick={() => toggleSection("contacts")}
                    className="flex items-center justify-between w-full mb-4"
                  >
                    <h3 className="font-bold text-foreground">Associated contacts (2)</h3>
                    <Users size={18} className="text-muted-foreground" />
                  </button>
                  {expandedSections.contacts && (
                    <div className="space-y-2 bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg">
                      {["Jack O'Neill", "Georges Hammond"].map((contact, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 bg-background rounded-lg border border-border hover:border-primary/50 transition-colors"
                        >
                          <span className="text-sm font-medium">{contact}</span>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handlePhoneClick(contact)}
                              className="p-1 hover:bg-primary/10 rounded transition-colors"
                              title="Call"
                            >
                              <PhoneIcon size={14} />
                            </button>
                            <button
                              onClick={() => handleEmailClick(contact)}
                              className="p-1 hover:bg-primary/10 rounded transition-colors"
                              title="Email"
                            >
                              <MailIcon size={14} />
                            </button>
                            <button className="p-1 hover:bg-primary/10 rounded transition-colors" title="Copy">
                              <Copy size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Middle Column */}
              <div className="col-span-2 space-y-6">
                {/* Stage */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <h3 className="font-bold text-foreground mb-4">Stage</h3>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar size={16} className="text-foreground" />
                        <span className="font-bold text-foreground">{stageLabel}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        in the current stage for <span className="font-medium text-foreground">{stageDays} days</span>{" "}
                        and opened for <span className="font-medium text-foreground">{totalDays} days</span>.
                      </p>
                    </div>
                    <button className="px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors font-medium text-sm whitespace-nowrap">
                      Change
                    </button>
                  </div>
                </div>

                {/* To Do */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-foreground">To do</h3>
                    <button
                      onClick={() => setShowAddTask(true)}
                      className="flex items-center gap-1 px-3 py-1 text-sm bg-primary/10 text-primary border border-primary rounded hover:bg-primary/20 transition-colors"
                    >
                      <Plus size={14} />
                      Add task
                    </button>
                  </div>
                  <div className="space-y-3">
                    {tasks.map((task) => (
                      <div key={task.id} className="bg-card border border-border rounded-lg p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Calendar size={16} className="text-foreground" />
                              <span
                                className={`font-bold ${task.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}
                              >
                                {task.title}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {task.date}
                              {task.time && ` from ${task.time}`}
                            </p>
                          </div>
                          <div className="flex gap-2 flex-wrap justify-end">
                            {task.type === "demo" && (
                              <>
                                <button
                                  onClick={() => handlePhoneClick("Demo")}
                                  className="px-3 py-1 text-sm border border-border rounded hover:bg-accent transition-colors flex items-center gap-1"
                                >
                                  <Phone size={14} />
                                  Phone call
                                </button>
                                <button className="px-3 py-1 text-sm border border-border rounded hover:bg-accent transition-colors">
                                  Paid
                                </button>
                                <button className="px-3 py-1 text-sm font-medium text-primary border border-primary rounded hover:bg-primary/10 transition-colors">
                                  Join call
                                </button>
                              </>
                            )}
                            {task.type === "email" && (
                              <>
                                <button
                                  onClick={() => handleEmailClick("Contact")}
                                  className="px-3 py-1 text-sm font-medium bg-primary/20 text-primary border border-primary rounded hover:bg-primary/30 transition-colors flex items-center gap-1"
                                >
                                  <Mail size={14} />
                                  Email
                                </button>
                                <button
                                  onClick={() => handleCompleteTask(task.id)}
                                  className="px-3 py-1 text-sm border border-border rounded hover:bg-accent transition-colors"
                                >
                                  Mark as done
                                </button>
                              </>
                            )}
                            {task.type === "todo" && (
                              <>
                                <button
                                  onClick={() => handleCompleteTask(task.id)}
                                  className={`px-3 py-1 text-sm border rounded transition-colors ${
                                    task.status === "done"
                                      ? "bg-green-100 border-green-300 text-green-700"
                                      : "border-border hover:bg-accent"
                                  }`}
                                >
                                  {task.status === "done" ? "✓ Done" : "Mark done"}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="col-span-1">
                {/* History */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-foreground">History</h3>
                    <button className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
                      All activities
                      <ChevronRight size={14} />
                    </button>
                  </div>
                  <div className="space-y-4">
                    {history.map((event, idx) => (
                      <div key={event.id} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm">
                            {event.icon}
                          </div>
                          {idx < history.length - 1 && <div className="w-0.5 h-12 bg-border mt-2" />}
                        </div>
                        <div className="pt-1 flex-1">
                          <p className="font-bold text-foreground text-sm">{event.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {event.date}, {event.time}
                          </p>
                          {event.description && <p className="text-sm text-foreground mt-1">{event.description}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="p-8">
              <h2 className="text-lg font-bold mb-4">Deal History</h2>
              <p className="text-muted-foreground">Full activity history and timeline coming soon</p>
            </div>
          )}

          {activeTab === "lists" && (
            <div className="p-8">
              <h2 className="text-lg font-bold mb-4">Lists</h2>
              <p className="text-muted-foreground">Deal lists and groupings coming soon</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddTask && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
          onClick={() => setShowAddTask(false)}
        >
          <div
            className="bg-background border border-border rounded-lg p-6 w-96 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Add Task</h2>
              <button onClick={() => setShowAddTask(false)} className="p-1 hover:bg-accent rounded">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Task title</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="Enter task title"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Type</label>
                <select
                  value={newTask.type}
                  onChange={(e) => setNewTask({ ...newTask, type: e.target.value as Task["type"] })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="todo">To Do</option>
                  <option value="call">Call</option>
                  <option value="email">Email</option>
                  <option value="demo">Demo</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due date</label>
                <input
                  type="date"
                  value={newTask.date}
                  onChange={(e) => setNewTask({ ...newTask, date: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowAddTask(false)}
                  className="flex-1 px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddTask}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                >
                  Add Task
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
