"use client"

import { useState, useEffect } from "react"
import { Plus, Edit2, Trash2, Mail, CheckCircle2, XCircle, Loader2, ShieldCheck, Server } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { smtpApi, type SmtpConfig } from "@/lib/api/smtp"
import { cn } from "@/lib/utils"

export function SmtpView() {
    const [configs, setConfigs] = useState<SmtpConfig[]>([])
    const [loading, setLoading] = useState(true)
    const [isSubmitLoading, setIsSubmitLoading] = useState(false)
    const [isTestLoading, setIsTestLoading] = useState(false)
    const [showDialog, setShowDialog] = useState(false)
    const [editingConfig, setEditingConfig] = useState<SmtpConfig | null>(null)

    const [formData, setFormData] = useState({
        provider_name: "",
        smtp_host: "",
        smtp_port: 587,
        smtp_user: "",
        smtp_pass: "",
        from_email: "",
        from_name: "",
        encryption: "tls",
        is_active: true,
        is_default: false,
    })

    useEffect(() => {
        fetchConfigs()
    }, [])

    const fetchConfigs = async () => {
        try {
            setLoading(true)
            const response = await smtpApi.getAll()
            setConfigs(response.data)
        } catch (error) {
            toast.error("Failed to fetch SMTP configurations")
        } finally {
            setLoading(false)
        }
    }

    const handleOpenAdd = () => {
        setEditingConfig(null)
        setFormData({
            provider_name: "",
            smtp_host: "",
            smtp_port: 587,
            smtp_user: "",
            smtp_pass: "",
            from_email: "",
            from_name: "",
            encryption: "tls",
            is_active: true,
            is_default: configs.length === 0,
        })
        setShowDialog(true)
    }

    const handleOpenEdit = (config: SmtpConfig) => {
        setEditingConfig(config)
        setFormData({
            provider_name: config.provider_name,
            smtp_host: config.smtp_host,
            smtp_port: config.smtp_port,
            smtp_user: config.smtp_user,
            smtp_pass: "", // Don't show password
            from_email: config.from_email,
            from_name: config.from_name,
            encryption: config.encryption,
            is_active: config.is_active,
            is_default: config.is_default,
        })
        setShowDialog(true)
    }

    const handleSubmit = async () => {
        try {
            if (!formData.provider_name || !formData.smtp_host || !formData.smtp_user || (!editingConfig && !formData.smtp_pass) || !formData.from_email) {
                toast.error("Please fill in all required fields")
                return
            }

            setIsSubmitLoading(true)
            if (editingConfig) {
                // If smtp_pass is empty, it means the user didn't change it,
                // so we should not send it to the API to avoid overwriting with an empty string.
                const { smtp_pass, ...restOfFormData } = formData;
                const dataToUpdate = smtp_pass ? formData : restOfFormData;

                await smtpApi.update(editingConfig.id, dataToUpdate)
                toast.success("SMTP configuration updated")
            } else {
                await smtpApi.create(formData)
                toast.success("SMTP configuration added")
            }
            setShowDialog(false)
            fetchConfigs()
        } catch (error) {
            toast.error("Failed to save SMTP configuration")
        } finally {
            setIsSubmitLoading(false)
        }
    }

    const handleDelete = async (id: number) => {
        if (!confirm("Are you sure you want to delete this configuration?")) return
        try {
            await smtpApi.delete(id)
            toast.success("SMTP configuration deleted")
            fetchConfigs()
        } catch (error) {
            toast.error("Failed to delete SMTP configuration")
        }
    }

    const handleTestConnection = async () => {
        try {
            if (!formData.smtp_host || !formData.smtp_user || (!editingConfig && !formData.smtp_pass)) {
                toast.error("Please provide host, user and password to test")
                return
            }
            setIsTestLoading(true)
            const testData = { ...formData }
            // If editing and pass is empty, we can't test because we don't have the pass on frontend
            if (editingConfig && !formData.smtp_pass) {
                toast.info("Please enter the password to test connection")
                setIsTestLoading(false)
                return
            }

            const response = await smtpApi.testConnection(testData)
            if (response.success) {
                toast.success("Connection successful!")
            } else {
                toast.error("Connection failed: " + response.message)
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Connection failed")
        } finally {
            setIsTestLoading(false)
        }
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">SMTP Settings</h1>
                    <p className="text-muted-foreground">Manage multiple SMTP servers for your marketing campaigns.</p>
                </div>
                <Button onClick={handleOpenAdd} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add SMTP Config
                </Button>
            </div>

            <div className="border rounded-lg bg-card overflow-hidden">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow>
                            <TableHead>Provider</TableHead>
                            <TableHead>Host & Port</TableHead>
                            <TableHead>User / From Email</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    <div className="flex items-center justify-center gap-2">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Loading configurations...
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : configs.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                    No SMTP configurations found. Add one to start sending emails.
                                </TableCell>
                            </TableRow>
                        ) : (
                            configs.map((config) => (
                                <TableRow key={config.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <div className="p-1.5 bg-blue-100 text-blue-600 rounded-md">
                                                <Mail className="h-4 w-4" />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="font-medium text-sm">{config.provider_name}</span>
                                                {config.is_default && (
                                                    <Badge variant="secondary" className="w-fit text-[10px] h-4 px-1.5 bg-blue-50 text-blue-700 border-blue-200">Default</Badge>
                                                )}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col text-sm">
                                            <span className="flex items-center gap-1.5">
                                                <Server className="h-3 w-3 text-muted-foreground" />
                                                {config.smtp_host}
                                            </span>
                                            <span className="text-xs text-muted-foreground ml-4.5">Port: {config.smtp_port} ({config.encryption.toUpperCase()})</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col text-sm">
                                            <span className="font-medium">{config.smtp_user}</span>
                                            <span className="text-xs text-muted-foreground">Sender: {config.from_name ? `${config.from_name} <${config.from_email}>` : config.from_email}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {config.is_active ? (
                                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 font-medium">
                                                <CheckCircle2 className="h-3 w-3" />
                                                Active
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-muted-foreground gap-1">
                                                <XCircle className="h-3 w-3" />
                                                Inactive
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(config)}>
                                                <Edit2 className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(config.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>{editingConfig ? "Edit SMTP Config" : "Add SMTP Config"}</DialogTitle>
                        <DialogDescription>
                            Configure the SMTP server details for sending emails.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="provider_name">Provider Name <span className="text-destructive">*</span></Label>
                                <Input
                                    id="provider_name"
                                    placeholder="e.g. Google Workspace"
                                    value={formData.provider_name}
                                    onChange={(e) => setFormData({ ...formData, provider_name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="encryption">Encryption</Label>
                                <Select
                                    value={formData.encryption}
                                // onValueChange={(v) => setFormData({ ...formData, encryption: v })}
                                >
                                    <SelectTrigger id="encryption">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="tls">
                                            TLS (Recommended)
                                        </SelectItem>
                                        <SelectItem
                                            value="ssl"
                                            disabled
                                            className="opacity-50 cursor-not-allowed pointer-events-none"
                                        >
                                            SSL
                                        </SelectItem>
                                        <SelectItem
                                            value="none"
                                            disabled
                                            className="opacity-50 cursor-not-allowed pointer-events-none"
                                        >
                                            None
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="col-span-2 space-y-2">
                                <Label htmlFor="smtp_host">SMTP Host <span className="text-destructive">*</span></Label>
                                <Input
                                    id="smtp_host"
                                    placeholder="smtp.example.com"
                                    value={formData.smtp_host}
                                    onChange={(e) => setFormData({ ...formData, smtp_host: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="smtp_port">Port <span className="text-destructive">*</span></Label>
                                <Input
                                    id="smtp_port"
                                    type="number"
                                    placeholder="587"
                                    value={formData.smtp_port}
                                    onChange={(e) => setFormData({ ...formData, smtp_port: parseInt(e.target.value) })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="smtp_user">SMTP User / Email <span className="text-destructive">*</span></Label>
                                <Input
                                    id="smtp_user"
                                    placeholder="user@example.com"
                                    value={formData.smtp_user}
                                    onChange={(e) => setFormData({ ...formData, smtp_user: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="smtp_pass">
                                    SMTP Password {editingConfig ? "(Leave blank to keep current)" : <span className="text-destructive">*</span>}
                                </Label>
                                <Input
                                    id="smtp_pass"
                                    type="password"
                                    placeholder="••••••••"
                                    value={formData.smtp_pass}
                                    onChange={(e) => setFormData({ ...formData, smtp_pass: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 border-t pt-4 mt-2">
                            <div className="space-y-2">
                                <Label htmlFor="from_email">Sender Email <span className="text-destructive">*</span></Label>
                                <Input
                                    id="from_email"
                                    placeholder="marketing@yourbrand.com"
                                    value={formData.from_email}
                                    onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="from_name">Sender Name</Label>
                                <Input
                                    id="from_name"
                                    placeholder="Your Brand Name"
                                    value={formData.from_name}
                                    onChange={(e) => setFormData({ ...formData, from_name: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t pt-4 px-1">
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id="is_active"
                                    checked={formData.is_active}
                                    onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                                />
                                <Label htmlFor="is_active" className="cursor-pointer">Active</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id="is_default"
                                    checked={formData.is_default}
                                    onCheckedChange={(v) => setFormData({ ...formData, is_default: v })}
                                />
                                <Label htmlFor="is_default" className="cursor-pointer">Default Server</Label>
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={handleTestConnection}
                            disabled={isTestLoading || isSubmitLoading}
                        >
                            {isTestLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                            Test Connection
                        </Button>
                        <Button onClick={handleSubmit} disabled={isSubmitLoading || isTestLoading}>
                            {isSubmitLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                            {editingConfig ? "Update Config" : "Save Config"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
