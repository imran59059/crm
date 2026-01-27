"use client"

import { useState, useEffect } from "react"
import {
    Loader2,
    Plus,
    Trash2,
    RefreshCw,
    Zap,
    Settings2,
    Check,
    X,
    PlusCircle,
    AlertCircle
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { scoringApi } from "@/lib/api/scoring"
import { cn } from "@/lib/utils"

export interface ScoringRule {
    id: string;
    tenant_id?: string | null;
    rule_name: string;
    field_name: string;
    condition: 'equals' | 'contains' | 'not_empty' | 'matches_regex';
    value: string;
    points: number;
    is_active: boolean;
    is_global?: boolean;
    created_at?: string;
    updated_at?: string;
}

export function ScoringRulesView() {
    const [rules, setRules] = useState<ScoringRule[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSyncing, setIsSyncing] = useState(false)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingRule, setEditingRule] = useState<Partial<ScoringRule> | null>(null)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        fetchRules()
    }, [])

    const fetchRules = async () => {
        try {
            setIsLoading(true)
            const response = await scoringApi.getRules()
            setRules(response.data)
        } catch (error) {
            console.error("Failed to fetch rules:", error)
            toast.error("Failed to load scoring rules")
        } finally {
            setIsLoading(false)
        }
    }

    const handleSync = async () => {
        try {
            setIsSyncing(true)
            await scoringApi.recalculate()
            toast.success("Lead scores recalculated successfully")
        } catch (error) {
            console.error("Failed to sync leads:", error)
            toast.error("Failed to recalculate lead scores")
        } finally {
            setIsSyncing(false)
        }
    }

    const handleToggleRule = async (rule: ScoringRule) => {
        try {
            const newActiveStatus = !rule.is_active
            if (rule.is_global) {
                await scoringApi.updateGlobalRulePreference(rule.id, { is_active: newActiveStatus })
            } else {
                await scoringApi.updateRule(rule.id, { ...rule, is_active: newActiveStatus })
            }
            setRules(rules.map(r => r.id === rule.id ? { ...r, is_active: newActiveStatus } : r))
            toast.success(`Rule ${newActiveStatus ? 'enabled' : 'disabled'}`)
        } catch (error) {
            console.error("Failed to toggle rule:", error)
            toast.error("Failed to update rule status")
        }
    }

    const handleDeleteRule = async (rule: ScoringRule) => {
        const message = rule.is_global
            ? "This is a System Default rule. Do you want to hide it from your list?"
            : "Are you sure you want to delete this rule?";

        if (!confirm(message)) return

        try {
            if (rule.is_global) {
                await scoringApi.updateGlobalRulePreference(rule.id, { is_active: false })
            } else {
                await scoringApi.deleteRule(rule.id)
            }
            setRules(rules.filter(r => r.id !== rule.id))
            toast.success(rule.is_global ? "Global rule hidden" : "Rule deleted successfully")
        } catch (error) {
            console.error("Failed to delete rule:", error)
            toast.error("Failed to remove rule")
        }
    }

    const handleOpenCreate = () => {
        setEditingRule({
            rule_name: "",
            field_name: "source",
            condition: "equals",
            value: "",
            points: 10,
            is_active: true
        })
        setIsDialogOpen(true)
    }

    const handleSaveRule = async () => {
        if (!editingRule?.rule_name || (!editingRule.value && editingRule.condition !== 'not_empty')) {
            toast.error("Please fill in all required fields")
            return
        }

        try {
            setIsSaving(true)
            if (editingRule.id) {
                const response: any = await scoringApi.updateRule(editingRule.id, editingRule)
                setRules(rules.map(r => r.id === editingRule.id ? response.data : r))
                toast.success("Rule updated")
            } else {
                const response: any = await scoringApi.createRule(editingRule)
                setRules([response.data, ...rules])
                toast.success("Rule created")
            }
            setIsDialogOpen(false)
        } catch (error) {
            console.error("Failed to save rule:", error)
            toast.error("Failed to save scoring rule")
        } finally {
            setIsSaving(false)
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        )
    }

    return (
        <div className="space-y-6 m-10">
            <div className="flex items-center justify-between">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight">Scoring Rules</h1>
                    <p className="text-muted-foreground text-lg">
                        Define automated rules to score leads based on their attributes.
                    </p>
                </div>
                <div className="flex gap-3">
                    <Button
                        variant="outline"
                        onClick={handleSync}
                        disabled={isSyncing}
                        className="border-blue-100 hover:bg-blue-50 text-blue-700"
                    >
                        {isSyncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                        Sync All Leads
                    </Button>
                    <Button onClick={handleOpenCreate} className="bg-blue-600 hover:bg-blue-700">
                        <Plus className="mr-2 h-4 w-4" /> Add Rule
                    </Button>
                </div>
            </div>

            {rules.length === 0 ? (
                <Card className="border-dashed border-2 py-12">
                    <CardContent className="flex flex-col items-center gap-4">
                        <div className="p-4 bg-gray-50 rounded-full">
                            <Settings2 className="h-8 w-8 text-gray-400" />
                        </div>
                        <div className="text-center">
                            <h3 className="font-semibold text-lg">No Rules Defined</h3>
                            <p className="text-gray-500 max-w-sm">
                                Create your first scoring rule to start automatically qualifying leads.
                            </p>
                        </div>
                        <Button onClick={handleOpenCreate} variant="outline" className="mt-2">
                            <PlusCircle className="mr-2 h-4 w-4" /> Create Rule
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4">
                    {rules.map((rule) => (
                        <Card key={rule.id} className={cn("transition-all border-l-4", rule.is_active ? (rule.points >= 0 ? "border-l-emerald-500" : "border-l-rose-500") : "border-l-gray-300 bg-gray-50/50")}>
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div className={cn("flex items-center gap-4 transition-opacity", !rule.is_active && "opacity-60")}>
                                        <div className={cn(
                                            "p-2 rounded-lg transition-all",
                                            !rule.is_active ? "bg-gray-200 text-gray-500 grayscale" : (rule.points >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700")
                                        )}>
                                            <Zap className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className={cn("font-bold text-lg", !rule.is_active && "text-muted-foreground")}>{rule.rule_name}</h3>
                                                {!rule.tenant_id && (
                                                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 rounded-full border border-blue-200">
                                                        System Default
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-muted-foreground">
                                                If <span className="font-semibold text-foreground uppercase">{rule.field_name.replace(/_/g, ' ')}</span>{' '}
                                                <span className="italic text-blue-600 lowercase">{rule.condition.replace(/_/g, ' ')}</span>{' '}
                                                {rule.condition !== 'not_empty' && <span className="font-semibold text-foreground">"{rule.value}"</span>}
                                                , then <span className={cn("font-bold", rule.is_active ? (rule.points >= 0 ? "text-emerald-600" : "text-rose-600") : "text-gray-400")}>
                                                    {rule.points >= 0 ? '+' : ''}{rule.points} points
                                                </span>
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <Switch
                                            checked={rule.is_active}
                                            onCheckedChange={() => handleToggleRule(rule)}
                                            className="data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-gray-300 border-transparent shadow-inner"
                                        />
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-gray-400 hover:text-red-600"
                                            onClick={() => handleDeleteRule(rule)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="w-[60%] sm:max-w-[90vw]">
                    <DialogHeader>
                        <DialogTitle>{editingRule?.id ? 'Edit' : 'Create'} Scoring Rule</DialogTitle>
                        <DialogDescription>
                            Define the conditions under which a lead should gain or lose points.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-6 py-4">
                        <div className="grid gap-2">
                            <label className="text-sm font-medium">Rule Name</label>
                            <Input
                                placeholder="e.g. High Value Industry Bonus"
                                value={editingRule?.rule_name || ""}
                                onChange={(e) => setEditingRule(prev => ({ ...prev!, rule_name: e.target.value }))}
                            />
                        </div>

                        <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100 space-y-4">
                            <p className="text-xs font-bold text-blue-800 uppercase tracking-wider">Rule Definition</p>
                            <div className="flex flex-wrap items-center gap-3 text-lg">
                                <span className="text-muted-foreground">If</span>
                                <Select
                                    value={editingRule?.field_name}
                                    onValueChange={(val) => setEditingRule(prev => ({ ...prev!, field_name: val }))}
                                >
                                    <SelectTrigger className="w-[180px] bg-white border-blue-200">
                                        <SelectValue placeholder="Field" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="source">Source</SelectItem>
                                        <SelectItem value="email">Email</SelectItem>
                                        <SelectItem value="job_title">Job Title</SelectItem>
                                        <SelectItem value="industry">Industry</SelectItem>
                                        <SelectItem value="company_name">Company</SelectItem>
                                        <SelectItem value="company_size">Company Size</SelectItem>
                                        <SelectItem value="annual_revenue">Annual Revenue</SelectItem>
                                        <SelectItem value="country">Country</SelectItem>
                                        <SelectItem value="website">Website</SelectItem>
                                        <SelectItem value="phone">Phone</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select
                                    value={editingRule?.condition}
                                    onValueChange={(val: any) => setEditingRule(prev => ({ ...prev!, condition: val }))}
                                >
                                    <SelectTrigger className="w-[160px] bg-white border-blue-200">
                                        <SelectValue placeholder="Condition" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="equals">Equals</SelectItem>
                                        <SelectItem value="contains">Contains</SelectItem>
                                        <SelectItem value="not_empty">Is Not Empty</SelectItem>
                                        <SelectItem value="matches_regex">Matches Regex</SelectItem>
                                    </SelectContent>
                                </Select>

                                {editingRule?.condition !== 'not_empty' && (
                                    <Input
                                        className="w-[200px] bg-white border-blue-200"
                                        placeholder="Value..."
                                        value={editingRule?.value || ""}
                                        onChange={(e) => setEditingRule(prev => ({ ...prev!, value: e.target.value }))}
                                    />
                                )}

                                <span className="text-muted-foreground">then</span>

                                <Input
                                    type="number"
                                    className="w-[80px] bg-white border-blue-200 font-bold"
                                    value={editingRule?.points || 0}
                                    onChange={(e) => setEditingRule(prev => ({ ...prev!, points: parseInt(e.target.value) || 0 }))}
                                />
                                <span className="text-muted-foreground">points</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Switch
                                id="active-switch"
                                checked={editingRule?.is_active}
                                onCheckedChange={(val) => setEditingRule(prev => ({ ...prev!, is_active: val }))}
                            />
                            <label htmlFor="active-switch" className="text-sm font-medium">Activate this rule immediately</label>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveRule} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700 min-w-[100px]">
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Rule'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
