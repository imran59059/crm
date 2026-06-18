"use client"

import { useState, useRef, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Mail, Send, Paperclip, Bold, Italic, List, Link as LinkIcon, Loader2, BookOpen, User } from "lucide-react"
import { activitiesApi } from "@/lib/api/activities"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface SendEmailModalProps {
    isOpen: boolean
    onClose: () => void
    lead: {
        id: string
        first_name: string
        last_name: string
        email?: string
    }
    onSuccess: () => void
}

const EMAIL_TEMPLATES = [
    { id: 'none', name: 'No Template (Blank)', subject: '', body: '' },
    {
        id: 'intro',
        name: 'Introduction Follow-up',
        subject: 'Quick follow-up from Wazo CRM',
        body: 'Hello {{name}},\n\nIt was great connecting with you. I wanted to follow up regarding our recent discussion about Wazo CRM and how it can help streamline your sales process.\n\nBest regards,\nSales Team'
    },
    {
        id: 'demo',
        name: 'Demo Invitation',
        subject: 'Schedule a Wazo CRM Demo',
        body: 'Hi {{name}},\n\nI’d love to show you a live demo of our platform. Do you have 15 minutes available this week?\n\nLooking forward to hearing from you.'
    },
    {
        id: 'thank-you',
        name: 'Thank You Note',
        subject: 'Thank you for your interest!',
        body: 'Dear {{name}},\n\nThank you for reaching out to us. We have received your inquiry and one of our specialists will be in touch shortly.'
    }
]

export function SendEmailModal({ isOpen, onClose, lead, onSuccess }: SendEmailModalProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [selectedTemplate, setSelectedTemplate] = useState('none')
    const [formData, setFormData] = useState({
        to: lead.email || '',
        subject: '',
        body: ''
    })
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    useEffect(() => {
        if (isOpen) {
            setFormData({
                to: lead.email || '',
                subject: '',
                body: ''
            })
            setSelectedTemplate('none')
        }
    }, [isOpen, lead.id, lead.email])

    const insertVariable = () => {
        const name = `${lead.first_name} ${lead.last_name}`.trim()
        const textarea = textareaRef.current

        if (textarea) {
            const start = textarea.selectionStart
            const end = textarea.selectionEnd
            const text = formData.body
            const before = text.substring(0, start)
            const after = text.substring(end, text.length)

            setFormData({
                ...formData,
                body: before + name + after
            })

            // Reset cursor position after React re-render
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start + name.length, start + name.length)
            }, 0)
        } else {
            setFormData({
                ...formData,
                body: formData.body + name
            })
        }
    }

    const handleTemplateChange = (templateId: string) => {
        setSelectedTemplate(templateId)
        const template = EMAIL_TEMPLATES.find(t => t.id === templateId)
        if (template) {
            const name = `${lead.first_name} ${lead.last_name}`.trim()
            setFormData({
                ...formData,
                subject: template.subject,
                body: template.body.replace('{{name}}', name)
            })
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setIsLoading(true)
            await activitiesApi.sendEmail({
                to: formData.to,
                subject: formData.subject || "Sent Email",
                body: formData.body,
                lead_id: lead.id
            })

            toast.success("Email sent successfully")
            onSuccess()
            onClose()
        } catch (error) {
            console.error("Failed to send email:", error)
            toast.error("Failed to send email")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent
                className="sm:max-w-[700px] p-0 overflow-hidden rounded-2xl border-none shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <form onSubmit={handleSubmit}>
                    <DialogHeader className="p-6 bg-primary/80 text-white">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                                <Mail size={20} className="text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-bold">Compose Email</DialogTitle>
                                <p className="text-emerald-100 text-xs mt-1">Send a personalized message to your lead</p>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="p-6 space-y-4 bg-card">
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="flex-1 space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1">
                                    <User size={10} className="text-emerald-600" />
                                    To
                                </Label>
                                <Input
                                    value={formData.to}
                                    onChange={(e) => setFormData({ ...formData, to: e.target.value })}
                                    className="border-slate-200 bg-slate-50/50 font-medium"
                                    placeholder="email@example.com"
                                    required
                                    disabled={true}
                                />
                            </div>
                            <div className="flex-1 space-y-2">
                                <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1">
                                    <BookOpen size={10} className="text-emerald-600" />
                                    Choose Template
                                </Label>
                                <Select value={selectedTemplate} onValueChange={handleTemplateChange}>
                                    <SelectTrigger className="border-slate-200 w-full">
                                        <SelectValue placeholder="Select a template" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {EMAIL_TEMPLATES.map(template => (
                                            <SelectItem key={template.id} value={template.id}>
                                                {template.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Subject</Label>
                            <Input
                                value={formData.subject}
                                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                className="border-slate-200"
                                placeholder="Enter email subject"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Message Content</Label>
                            <div className="border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
                                {/* Toolbar Placeholder */}
                                <div className="bg-muted border-b border-border p-2 flex items-center gap-1">
                                    {/* <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-card hover:text-primary transition-colors">
                                        <Bold size={16} />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-card hover:text-primary transition-colors">
                                        <Italic size={16} />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-card hover:text-primary transition-colors">
                                        <List size={16} />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-card hover:text-primary transition-colors">
                                        <LinkIcon size={16} />
                                    </Button>
                                    <div className="w-px h-4 bg-border mx-1" /> */}
                                    <Button type="button" variant="ghost" size="sm" onClick={insertVariable} className="h-8 text-[11px] font-bold text-muted-foreground uppercase tracking-tight">
                                        [Lead Name]
                                    </Button>
                                </div>
                                <Textarea
                                    ref={textareaRef}
                                    value={formData.body}
                                    onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                                    className="min-h-[250px] border-none rounded-none focus-visible:ring-0 text-sm leading-relaxed p-4"
                                    placeholder="Write your message here..."
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="p-6 bg-muted/30 border-t border-border flex items-center justify-between gap-3">
                        {/* <Button type="button" variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-muted">
                            <Paperclip size={18} className="mr-2" />
                            Attach File
                        </Button> */}
                        <div className="flex items-center gap-3">
                            {/* <Button type="button" variant="outline" onClick={onClose} disabled={isLoading} className="border-slate-300">
                                Save as Draft
                            </Button> */}
                            <Button type="submit" disabled={isLoading} className="bg-primary/80 hover:bg-primary/50 text-white px-8 font-bold group">
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        Send Email
                                        <Send size={16} className="ml-2 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                    </>
                                )}
                            </Button>
                        </div>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
