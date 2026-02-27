"use client"

import { useState, useRef, useEffect } from "react"
import {
  ArrowLeft,
  Plus,
  Mail,
  Clock,
  GitBranch,
  Trash2,
  GripVertical,
  ChevronDown,
  ChevronUp,
  Play,
  Pause,
  Users,
  MousePointerClick,
  MessageSquare,
  Eye,
  Code,
  Bold,
  Italic,
  Underline,
  Link,
  List,
  AlignLeft,
  User,
  Building2,
  Briefcase,
  Globe,
  Send,
  Save,
  Settings,
  BarChart3,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { sequenceApi } from "@/lib/api/sequences"
import { smtpApi, SmtpConfig } from "@/lib/api/smtp"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"


interface Step {
  id: string
  type: "email" | "delay" | "condition"
  subject?: string
  body?: string
  delayDays?: number
  delayHours?: number
  delayMinutes?: number
  conditionType?: "opened" | "not_opened"
  conditionValue?: string
  trueStepIndex?: number
  falseStepIndex?: number
  nextStepIndex?: number // NEW: specify next step or -1 for end
  trueBranch?: string // frontend label
  falseBranch?: string // frontend label
}

interface SequenceBuilderProps {
  sequenceId: string | null
  onBack: () => void
}

const variableTokens = [
  { label: "First Name", value: "{{first_name}}", icon: User },
  { label: "Last Name", value: "{{last_name}}", icon: User },
  { label: "Company", value: "{{company}}", icon: Building2 },
  { label: "Job Title", value: "{{job_title}}", icon: Briefcase },
  { label: "Website", value: "{{website}}", icon: Globe },
]

const defaultSteps: Step[] = [
  {
    id: "1",
    type: "email",
    subject: "Quick intro from {{company}}",
    body: "Hi {{first_name}},\n\nI came across your profile and noticed you're heading up growth at {{company}}. We've been helping similar companies streamline their outbound process and I thought it'd be worth connecting.\n\nWould you be open to a quick 15-min call this week?\n\nBest,\nAlex",
  },
  { id: "2", type: "delay", delayDays: 2, delayHours: 0, delayMinutes: 0 },
  {
    id: "3",
    type: "condition",
    conditionType: "opened",
    trueStepIndex: 3,
    falseStepIndex: 4
  },
  {
    id: "4",
    type: "email",
    subject: "Re: Quick intro from {{company}}",
    body: "Hi {{first_name}},\n\nJust following up on my previous note. I understand things get busy.\n\nHere's a quick case study showing how we helped a team similar to yours increase qualified meetings by 3x: [link]\n\nWorth a look?\n\nBest,\nAlex",
  },
  {
    id: "5",
    type: "email",
    subject: "Last try, {{first_name}}",
    body: "Hi {{first_name}},\n\nI'll keep this short - I don't want to be a bother. If outbound optimization isn't a priority right now, no worries at all.\n\nBut if it is, I'd love 15 minutes to show you what we're building.\n\nEither way, wishing you and the {{company}} team all the best.\n\nCheers,\nAlex",
  },
]

export function SequenceBuilder({ sequenceId, onBack }: SequenceBuilderProps) {
  const [steps, setSteps] = useState<Step[]>(defaultSteps)
  const [selectedStepId, setSelectedStepId] = useState<string | null>("1")
  const [showPreview, setShowPreview] = useState(true)
  const [sequenceName, setSequenceName] = useState(sequenceId ? "" : "New Sequence")
  const [editingName, setEditingName] = useState(false)
  const [settingsTab, setSettingsTab] = useState<"settings" | "analytics">("settings")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<"active" | "paused" | "draft">("draft")
  const [smtpConfigs, setSmtpConfigs] = useState<SmtpConfig[]>([])
  const [selectedSmtpId, setSelectedSmtpId] = useState<string>("")
  const [selectedSenderEmail, setSelectedSenderEmail] = useState<string>("")
  const [dailySendLimit, setDailySendLimit] = useState<number>(50)
  const [initialLimit, setInitialLimit] = useState<number>(0)
  const editorRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    fetchSmtpConfigs()
    if (sequenceId) {
      fetchSequence()
    }
  }, [sequenceId])

  const fetchSmtpConfigs = async () => {
    try {
      const res = await smtpApi.getAll()
      if (res.success) {
        setSmtpConfigs(res.data)
        // If not editing or email not set, set default from primary
        if (res.data.length > 0) {
           const active = selectedSmtpId 
             ? res.data.find((c: any) => String(c.id) === selectedSmtpId)
             : res.data.find((c: any) => c.is_default);
           
           if (active && (!selectedSenderEmail || selectedSenderEmail === "")) {
             setSelectedSenderEmail(active.from_email);
           }
        }
      }
    } catch (error) {
      console.error("Failed to fetch SMTP configs")
    }
  }

  const fetchSequence = async () => {
    try {
      setLoading(true)
      const res = await sequenceApi.getById(sequenceId!)
      if (res.success) {
        const seq = res.data
        setSequenceName(seq.name)
        setStatus(seq.status)
        if (seq.smtp_config_id) setSelectedSmtpId(seq.smtp_config_id)
        if (seq.sender_email) setSelectedSenderEmail(seq.sender_email)
        if (seq.daily_send_limit) {
          setDailySendLimit(seq.daily_send_limit)
          setInitialLimit(seq.daily_send_limit)
        }
        const mappedSteps = seq.steps.map((s: any) => ({
          id: s.id.toString(),
          type: s.step_type,
          subject: s.subject,
          body: s.body,
          delayDays: s.delay_days,
          delayHours: s.delay_hours,
          delayMinutes: s.delay_minutes,
          conditionType: s.condition_type,
          conditionValue: s.condition_value,
          trueStepIndex: s.true_step_index,
          falseStepIndex: s.false_step_index,
          nextStepIndex: s.next_step_index
        }))
        setSteps(mappedSteps.length > 0 ? mappedSteps : defaultSteps)
        if (mappedSteps.length > 0) setSelectedStepId(mappedSteps[0].id)
      }
    } catch (error) {
      toast.error("Failed to load sequence")
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (activate = false) => {
    try {
      const activeConfig = selectedSmtpId 
        ? smtpConfigs.find(c => String(c.id) === selectedSmtpId)
        : smtpConfigs.find(c => c.is_default);
      
      const totalLimit = activeConfig?.provider_limit || 200;
      const allocatedOther = (activeConfig?.allocated_limit || 0) - initialLimit;
      const availableLimit = Math.max(0, totalLimit - allocatedOther);
      
      if (dailySendLimit > availableLimit) {
        toast.error(`Daily send limit cannot exceed available capacity (${availableLimit}). Total SMTP limit is ${totalLimit}, other sequences use ${allocatedOther}.`);
        return;
      }

      setSaving(true)
      const payload = {
        name: sequenceName,
        status: activate ? "active" : status,
        smtp_config_id: selectedSmtpId || null,
        sender_email: selectedSenderEmail || null,
        daily_send_limit: dailySendLimit,
        steps: steps.map((s, idx) => ({
          step_type: s.type,
          order_index: idx,
          subject: s.subject,
          body: s.body,
          delay_days: s.delayDays || 0,
          delay_hours: s.delayHours || 0,
          delay_minutes: s.delayMinutes || 0,
          condition_type: s.conditionType,
          condition_value: s.conditionValue,
          true_step_index: s.trueStepIndex,
          false_step_index: s.falseStepIndex,
          next_step_index: s.nextStepIndex
        })),
        smtp_config_id: selectedSmtpId || null
      }

      const res = sequenceId
        ? await sequenceApi.update(sequenceId, payload)
        : await sequenceApi.create(payload)

      if (res.success) {
        toast.success(sequenceId ? "Sequence updated" : "Sequence created")
        if (activate || !sequenceId) onBack()
      }
    } catch (error) {
      toast.error("Failed to save sequence")
    } finally {
      setSaving(false)
    }
  }

  const selectedStep = steps.find((s) => s.id === selectedStepId)

  const addStep = (type: "email" | "delay" | "condition", afterId?: string) => {
    const newStep: Step = {
      id: Date.now().toString(),
      type,
      ...(type === "email" && { subject: "", body: "" }),
      ...(type === "delay" && { delayDays: 1, delayHours: 0 }),
      ...(type === "condition" && { conditionType: "opened", conditionValue: "", trueBranch: "", falseBranch: "" }),
    }
    if (afterId) {
      const idx = steps.findIndex((s) => s.id === afterId)
      const updated = [...steps]
      updated.splice(idx + 1, 0, newStep)
      setSteps(updated)
    } else {
      setSteps([...steps, newStep])
    }
    setSelectedStepId(newStep.id)
  }

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id))
    if (selectedStepId === id) {
      setSelectedStepId(steps[0]?.id || null)
    }
  }

  const updateStep = (id: string, updates: Partial<Step>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)))
  }

  const insertVariable = (variable: string) => {
    if (!selectedStep || selectedStep.type !== "email" || !editorRef.current) return
    const textarea = editorRef.current
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const text = selectedStep.body || ""
    const newText = text.substring(0, start) + variable + text.substring(end)
    updateStep(selectedStep.id, { body: newText })
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(start + variable.length, start + variable.length)
    }, 0)
  }

  const renderPreviewText = (text: string) => {
    return text
      .replace(/\{\{first_name\}\}/g, "Sarah")
      .replace(/\{\{last_name\}\}/g, "Chen")
      .replace(/\{\{company\}\}/g, "Acme Corp")
      .replace(/\{\{job_title\}\}/g, "VP of Sales")
      .replace(/\{\{website\}\}/g, "acme.com")
  }

  const emailStepCount = steps.filter((s) => s.type === "email").length

  const analytics = {
    sent: 1248,
    opened: 602,
    replied: 156,
    openRate: 48.2,
    replyRate: 12.5,
    bounced: 23,
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-card">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors">
            <ArrowLeft size={18} />
          </button>
          {editingName ? (
            <input
              value={sequenceName}
              onChange={(e) => setSequenceName(e.target.value)}
              onBlur={() => setEditingName(false)}
              onKeyDown={(e) => e.key === "Enter" && setEditingName(false)}
              className="border-b-2 border-primary bg-transparent text-lg font-semibold text-foreground outline-none"
              autoFocus
            />
          ) : (
            <button onClick={() => setEditingName(true)} className="text-lg font-semibold text-foreground hover:text-primary transition-colors">
              {sequenceName}
            </button>
          )}
          <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {emailStepCount} emails
          </span>
        </div>
        <div className="flex items-center gap-2">
          {loading && <span className="text-xs text-muted-foreground animate-pulse mr-2">Loading...</span>}
          <button
            onClick={() => handleSave(false)}
            disabled={saving || loading}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-border bg-transparent px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
          >
            <Save size={15} />
            {saving ? "Saving..." : "Save Draft"}
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={saving || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Play size={15} />
            <span className="hidden sm:inline">{saving ? "Activating..." : "Activate"}</span>
          </button>
        </div>
      </div>

      {/* Three Column Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Column: Step Flow */}
        <div className="w-72 flex-shrink-0 border-r border-border bg-card overflow-y-auto hidden md:block">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Sequence Steps</h3>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/20 transition-colors">
                    <Plus size={13} /> Add
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem onClick={() => addStep("email")} className="cursor-pointer">
                    <Mail size={14} className="mr-2" /> Email Step
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => addStep("delay")} className="cursor-pointer">
                    <Clock size={14} className="mr-2" /> Wait / Delay
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => addStep("condition")} className="cursor-pointer">
                    <GitBranch size={14} className="mr-2" /> Condition
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Steps */}
            <div className="space-y-0">
              {steps.map((step, i) => (
                <div key={step.id}>
                  {/* Connector Line */}
                  {i > 0 && (
                    <div className="flex justify-center py-1">
                      <div className="h-5 w-px bg-border" />
                    </div>
                  )}
                  <button
                    onClick={() => setSelectedStepId(step.id)}
                    className={cn(
                      "group w-full rounded-lg border p-3 text-left transition-all",
                      selectedStepId === step.id
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                        : "border-border bg-card hover:border-primary/30 hover:bg-secondary/50",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={cn(
                          "mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md",
                          step.type === "email" && "bg-blue-100 text-blue-600",
                          step.type === "delay" && "bg-amber-100 text-amber-600",
                          step.type === "condition" && "bg-violet-100 text-violet-600",
                        )}
                      >
                        {step.type === "email" && <Mail size={14} />}
                        {step.type === "delay" && <Clock size={14} />}
                        {step.type === "condition" && <GitBranch size={14} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {step.type === "email" ? `Email ${steps.filter((s, j) => s.type === "email" && j <= i).length}` : step.type === "delay" ? "Wait" : "Condition"}
                          </span>
                          <button
                            onClick={(e) => { e.stopPropagation(); removeStep(step.id) }}
                            className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-muted-foreground hover:text-destructive transition-all"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs text-foreground truncate">
                          {step.type === "email" && (step.subject || "No subject")}
                          {step.type === "delay" && `${step.delayDays || 0}d ${step.delayHours || 0}h`}
                          {step.type === "condition" && `If ${step.conditionType}`}
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Add Step Button Between Steps */}
                  {i < steps.length - 1 && (
                    <div className="flex justify-center py-1">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="flex h-5 w-5 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary hover:bg-primary/5 transition-all">
                            <Plus size={10} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="center" className="w-36">
                          <DropdownMenuItem onClick={() => addStep("email", step.id)} className="cursor-pointer">
                            <Mail size={14} className="mr-2" /> Email
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => addStep("delay", step.id)} className="cursor-pointer">
                            <Clock size={14} className="mr-2" /> Delay
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => addStep("condition", step.id)} className="cursor-pointer">
                            <GitBranch size={14} className="mr-2" /> Condition
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center Column: Editor */}
        <div className="flex-1 overflow-y-auto">
          {selectedStep ? (
            <div className="p-4 lg:p-6 max-w-5xl mx-auto">
              {selectedStep.type === "email" && (
                <div className="space-y-4">
                  {/* Subject Line */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Subject Line</label>
                    <input
                      type="text"
                      value={selectedStep.subject || ""}
                      onChange={(e) => updateStep(selectedStep.id, { subject: e.target.value })}
                      placeholder="Enter email subject..."
                      className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>

                  {/* Variable Buttons */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Insert Variable</label>
                    <div className="flex flex-wrap gap-2">
                      {variableTokens.map((v) => (
                        <button
                          key={v.value}
                          onClick={() => insertVariable(v.value)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary hover:border-primary/30 transition-colors"
                        >
                          <v.icon size={12} className="text-primary" />
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Formatting Toolbar */}
                  <div className="flex items-center gap-1 rounded-t-lg border border-b-0 border-border bg-secondary/50 px-2 py-1.5">
                    <button className="rounded p-1.5 text-muted-foreground hover:bg-card hover:text-foreground transition-colors"><Bold size={14} /></button>
                    <button className="rounded p-1.5 text-muted-foreground hover:bg-card hover:text-foreground transition-colors"><Italic size={14} /></button>
                    <button className="rounded p-1.5 text-muted-foreground hover:bg-card hover:text-foreground transition-colors"><Underline size={14} /></button>
                    <div className="mx-1 h-4 w-px bg-border" />
                    <button className="rounded p-1.5 text-muted-foreground hover:bg-card hover:text-foreground transition-colors"><Link size={14} /></button>
                    <button className="rounded p-1.5 text-muted-foreground hover:bg-card hover:text-foreground transition-colors"><List size={14} /></button>
                    <button className="rounded p-1.5 text-muted-foreground hover:bg-card hover:text-foreground transition-colors"><AlignLeft size={14} /></button>
                    <div className="flex-1" />
                    <button
                      onClick={() => setShowPreview(!showPreview)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium transition-colors",
                        showPreview ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Eye size={13} /> Preview
                    </button>
                  </div>

                  {/* Editor + Preview Split */}
                  <div className={cn("grid gap-0", showPreview ? "lg:grid-cols-2" : "grid-cols-1")}>
                    {/* Editor */}
                    <div className={cn("relative", showPreview ? "border border-border rounded-bl-lg lg:rounded-bl-lg lg:rounded-br-none" : "border border-border rounded-b-lg")}>
                      <textarea
                        ref={editorRef}
                        value={selectedStep.body || ""}
                        onChange={(e) => updateStep(selectedStep.id, { body: e.target.value })}
                        placeholder="Write your email body..."
                        className="h-72 w-full resize-none bg-card p-4 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none font-mono rounded-b-lg"
                      />
                    </div>

                    {/* Preview */}
                    {showPreview && (
                      <div className="border border-l-0 border-border rounded-br-lg bg-secondary/30 p-4 hidden lg:block">
                        <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
                          <Eye size={13} />
                          <span className="font-semibold uppercase tracking-wider">Live Preview</span>
                        </div>
                        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
                          <div className="mb-3 border-b border-border pb-3">
                            <p className="text-xs text-muted-foreground">Subject</p>
                            <p className="text-sm font-medium text-foreground">{renderPreviewText(selectedStep.subject || "")}</p>
                          </div>
                          <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                            {renderPreviewText(selectedStep.body || "")}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedStep.type === "delay" && (
                <div className="max-w-md">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                      <Clock size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-foreground">Wait Step</h3>
                      <p className="text-sm text-muted-foreground">Pause the sequence before the next step.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Days</label>
                      <input
                        type="number"
                        min={0}
                        value={selectedStep.delayDays || 0}
                        onChange={(e) => updateStep(selectedStep.id, { delayDays: Number.parseInt(e.target.value) || 0 })}
                        className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Hours</label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={selectedStep.delayHours || 0}
                        onChange={(e) => updateStep(selectedStep.id, { delayHours: Number.parseInt(e.target.value) || 0 })}
                        className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Minutes</label>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={selectedStep.delayMinutes || 0}
                        onChange={(e) => updateStep(selectedStep.id, { delayMinutes: Number.parseInt(e.target.value) || 0 })}
                        className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Wait for {selectedStep.delayDays || 0}d {selectedStep.delayHours || 0}h {selectedStep.delayMinutes || 0}m before proceeding.
                  </p>
                </div>
              )}

              {selectedStep.type === "condition" && (
                <div className="max-w-lg">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                      <GitBranch size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-foreground">Condition Branch</h3>
                      <p className="text-sm text-muted-foreground">Split the sequence based on contact behavior.</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">If contact has...</label>
                      <select
                        value={selectedStep.conditionType || "opened"}
                        onChange={(e) => updateStep(selectedStep.id, { conditionType: e.target.value as "opened" | "not_opened" })}
                        className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="opened">Opened</option>
                        {/* <option value="clicked">Clicked a link</option>
                        <option value="replied">Replied to email</option> */}
                        <option value="not_opened">Not opened</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-lg border-2 border-emerald-200 bg-emerald-50/50 p-3">
                        <p className="mb-1 text-xs font-semibold text-emerald-700 uppercase tracking-wider">If True (Yes)</p>
                        <select
                          value={selectedStep.trueStepIndex ?? ""}
                          onChange={(e) => updateStep(selectedStep.id, { trueStepIndex: e.target.value ? Number(e.target.value) : undefined })}
                          className="w-full rounded-md border border-emerald-200 bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-400"
                        >
                          <option value="">End Sequence</option>
                          {steps.map((s, idx) => (
                            <option key={s.id} value={idx}>Step {idx + 1}: {s.type.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>
                      <div className="rounded-lg border-2 border-rose-200 bg-rose-50/50 p-3">
                        <p className="mb-1 text-xs font-semibold text-rose-700 uppercase tracking-wider">If False (No)</p>
                        <select
                          value={selectedStep.falseStepIndex ?? ""}
                          onChange={(e) => updateStep(selectedStep.id, { falseStepIndex: e.target.value ? Number(e.target.value) : undefined })}
                          className="w-full rounded-md border border-rose-200 bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-rose-400"
                        >
                          <option value="">End Sequence</option>
                          {steps.map((s, idx) => (
                            <option key={s.id} value={idx}>Step {idx + 1}: {s.type.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center p-8">
              <div className="text-center">
                <Mail size={40} className="mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">Select a step from the left to edit it.</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Settings & Analytics */}
        <div className="w-72 flex-shrink-0 border-l border-border bg-card overflow-y-auto hidden xl:block">
          <div className="border-b border-border">
            <div className="flex">
              <button
                onClick={() => setSettingsTab("settings")}
                className={cn(
                  "flex-1 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2",
                  settingsTab === "settings" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <Settings size={13} className="inline mr-1.5" />
                Settings
              </button>
              <button
                onClick={() => setSettingsTab("analytics")}
                className={cn(
                  "flex-1 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2",
                  settingsTab === "analytics" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <BarChart3 size={13} className="inline mr-1.5" />
                Analytics
              </button>
            </div>
          </div>

          {settingsTab === "settings" && (
            <div className="p-4 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-all">Sender Account</label>
                <div className="relative group">
                  <select
                    value={selectedSmtpId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedSmtpId(val);
                      const config = val 
                        ? smtpConfigs.find(c => String(c.id) === val) 
                        : smtpConfigs.find(c => c.is_default);
                      if (config) setSelectedSenderEmail(config.from_email);
                    }}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 appearance-none transition-all pr-8"
                  >
                    <option value="">Default System Email</option>
                    {smtpConfigs.map((config) => (
                      <option key={config.id} value={config.id}>
                        {config.from_name} ({config.from_email})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none group-hover:text-foreground transition-colors" />
                </div>
                {selectedSmtpId && (
                  <p className="mt-1.5 text-[10px] text-emerald-600 font-medium flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                    <span className="h-1 w-1 rounded-full bg-emerald-500" /> Custom sender active
                  </p>
                )}
              </div>

              {(() => {
                const activeConfig = selectedSmtpId 
                  ? smtpConfigs.find(c => String(c.id) === selectedSmtpId)
                  : smtpConfigs.find(c => c.is_default);
                
                if (!activeConfig) return null;

                return (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-all">Sender Email</label>
                    <div className="relative group">
                      <select
                        value={selectedSenderEmail}
                        onChange={(e) => setSelectedSenderEmail(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 appearance-none transition-all pr-8"
                      >
                        <option value="">Select an email</option>
                        <option value={activeConfig.from_email}>
                          {activeConfig.from_email} (Primary)
                        </option>
                        {(() => {
                           // Robust array check
                           let emails = activeConfig.sender_emails;
                           if (typeof emails === 'string') {
                             try { emails = JSON.parse(emails); } catch(e) { emails = []; }
                           }
                           return Array.isArray(emails) ? emails.map(email => (
                             <option key={email} value={email}>{email}</option>
                           )) : null;
                        })()}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none group-hover:text-foreground transition-colors" />
                    </div>
                  </div>
                );
              })()}
              {/* <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Timezone</label>
                <select className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                  <option>Recipient's timezone</option>
                  <option>UTC</option>
                  <option>EST (UTC-5)</option>
                  <option>PST (UTC-8)</option>
                </select>
              </div> */}


              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Daily Send Limit</label>
                <div className="space-y-1">
                  <Input
                    type="number"
                    value={dailySendLimit}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      const activeConfig = selectedSmtpId 
                        ? smtpConfigs.find(c => String(c.id) === selectedSmtpId)
                        : smtpConfigs.find(c => c.is_default);
                      
                      const totalLimit = activeConfig?.provider_limit || 200;
                      const allocatedOther = (Number(activeConfig?.allocated_limit) || 0) - initialLimit;
                      const availableLimit = Math.max(0, totalLimit - allocatedOther);
                      
                      if (val > availableLimit) {
                        setDailySendLimit(availableLimit);
                        toast.error(`Capped at available capacity: ${availableLimit}`);
                      } else {
                        setDailySendLimit(val);
                      }
                    }}
                    className="w-full"
                  />
                  {(() => {
                    const activeConfig = selectedSmtpId 
                      ? smtpConfigs.find(c => String(c.id) === selectedSmtpId)
                      : smtpConfigs.find(c => c.is_default);
                    
                    if (!activeConfig) return null;
                    
                    const totalLimit = activeConfig.provider_limit || 200;
                    const usedInOtherSeqs = (Number(activeConfig.allocated_limit) || 0) - initialLimit;
                    const available = Math.max(0, totalLimit - usedInOtherSeqs);

                    return (
                      <div className="mt-2 p-2.5 rounded-md bg-muted/50 border border-border/50 space-y-2">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-muted-foreground">SMTP Total Capacity</span>
                          <span className="text-foreground">{totalLimit} / day</span>
                        </div>
                        <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-primary h-full transition-all duration-500" 
                            style={{ width: `${Math.min(100, (usedInOtherSeqs / totalLimit) * 100)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-amber-600">Reserved in other sequences: {usedInOtherSeqs}</span>
                          <span className="text-emerald-600 font-bold">Available: {available}</span>
                        </div>
                      </div>
                    );
                  })()}
                  <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
                    Set how many emails this specific sequence should send per day.
                  </p>
                </div>
              </div>
            </div>
          )}

          {settingsTab === "analytics" && (
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-secondary/50 p-3 text-center">
                  <Send size={16} className="mx-auto mb-1 text-blue-500" />
                  <p className="text-lg font-bold text-foreground">{analytics.sent.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Sent</p>
                </div>
                <div className="rounded-lg bg-secondary/50 p-3 text-center">
                  <Eye size={16} className="mx-auto mb-1 text-emerald-500" />
                  <p className="text-lg font-bold text-foreground">{analytics.opened.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Opened</p>
                </div>
                <div className="rounded-lg bg-secondary/50 p-3 text-center">
                  <MessageSquare size={16} className="mx-auto mb-1 text-primary" />
                  <p className="text-lg font-bold text-foreground">{analytics.replied}</p>
                  <p className="text-xs text-muted-foreground">Replied</p>
                </div>
                <div className="rounded-lg bg-secondary/50 p-3 text-center">
                  <MousePointerClick size={16} className="mx-auto mb-1 text-amber-500" />
                  <p className="text-lg font-bold text-foreground">{analytics.bounced}</p>
                  <p className="text-xs text-muted-foreground">Bounced</p>
                </div>
              </div>

              {/* Rates */}
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-muted-foreground">Open Rate</span>
                    <span className="text-sm font-bold text-foreground">{analytics.openRate}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${analytics.openRate}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-muted-foreground">Reply Rate</span>
                    <span className="text-sm font-bold text-foreground">{analytics.replyRate}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${analytics.replyRate * 3}%` }} />
                  </div>
                </div>
              </div>

              {/* Per-Step Breakdown */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Per-Step Performance</h4>
                <div className="space-y-2">
                  {steps
                    .filter((s) => s.type === "email")
                    .map((step, i) => (
                      <div key={step.id} className="rounded-lg border border-border p-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-foreground">Email {i + 1}</span>
                          <span className="text-xs text-muted-foreground">{[52, 45, 38][i] || 30}% open</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-secondary">
                          <div className="h-full rounded-full bg-blue-400" style={{ width: `${[52, 45, 38][i] || 30}%` }} />
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Step Selector */}
      <div className="md:hidden border-t border-border bg-card p-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {steps.map((step, i) => (
            <button
              key={step.id}
              onClick={() => setSelectedStepId(step.id)}
              className={cn(
                "flex-shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
                selectedStepId === step.id
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              {step.type === "email" ? `Email ${steps.filter((s, j) => s.type === "email" && j <= i).length}` : step.type === "delay" ? "Wait" : "If/Else"}
            </button>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex-shrink-0 rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary">
                <Plus size={12} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => addStep("email")} className="cursor-pointer"><Mail size={14} className="mr-2" /> Email</DropdownMenuItem>
              <DropdownMenuItem onClick={() => addStep("delay")} className="cursor-pointer"><Clock size={14} className="mr-2" /> Delay</DropdownMenuItem>
              <DropdownMenuItem onClick={() => addStep("condition")} className="cursor-pointer"><GitBranch size={14} className="mr-2" /> Condition</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div >
  )
}
