"use client"

import { useState, useEffect } from "react"
import { Loader2, Zap, Target, DollarSign, UserCheck, Clock, AlertTriangle, History, CheckCircle2, ChevronDown, Award } from "lucide-react"
import { PieChart, Pie, BarChart, Bar, XAxis, YAxis, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { scoringApi, type ScoringData } from "@/lib/api/scoring"
import { cn } from "@/lib/utils"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { TooltipProvider, Tooltip as UITooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"

interface LeadScoringTabProps {
    leadId: string
    onScoreUpdate?: () => void
}

export function LeadScoringTab({ leadId, onScoreUpdate }: LeadScoringTabProps) {
    const [framework, setFramework] = useState<'BANT' | 'CHAMP'>('BANT')
    const [data, setData] = useState<any>({})
    const [history, setHistory] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    useEffect(() => {
        fetchHistory()
    }, [leadId])

    const fetchHistory = async () => {
        try {
            setIsLoading(true)
            const response = await scoringApi.getHistory(leadId)
            setHistory(response.data)
        } catch (error) {
            console.error("Failed to fetch scoring history:", error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleScoreSubmit = async () => {
        try {
            setIsSubmitting(true)
            // Normalize 1-10 scores to 10-100 for backend consistency
            const normalizedData = { ...data };
            const frameworks = {
                'BANT': ['budget', 'authority', 'need', 'timeline'],
                'CHAMP': ['challenges', 'authority', 'money', 'priority']
            };

            const fieldsToNormalize = frameworks[framework as 'BANT' | 'CHAMP'];
            if (fieldsToNormalize) {
                fieldsToNormalize.forEach(field => {
                    if (normalizedData[field]) {
                        normalizedData[field] = Number(normalizedData[field]) * 2.5;
                    }
                });
            }

            await scoringApi.addScore(leadId, {
                framework_type: framework,
                data: normalizedData
            })
            toast.success("Lead score updated successfully!")
            fetchHistory()
            if (onScoreUpdate) onScoreUpdate()
        } catch (error) {
            console.error("Failed to update score:", error)
            toast.error("Failed to update lead score")
        } finally {
            setIsSubmitting(false)
        }
    }



    const getSliderLabel = (val: number) => {
        if (val === 0) return { text: "Not Set", color: "text-muted-foreground" };
        if (val <= 3) return { text: "Low / Generic", color: "text-red-500" };
        if (val <= 7) return { text: "Medium / Solid", color: "text-blue-500" };
        return { text: "High / Critical", color: "text-green-500" };
    }

    const renderBANTForm = () => (
        <div className="grid grid-cols-2 gap-3 py-1">
            {[
                { field: 'budget', label: 'Budget', icon: <DollarSign className="h-3 w-3" />, color: "text-green-500", bg: "bg-green-50" },
                { field: 'authority', label: 'Authority', icon: <UserCheck className="h-3 w-3" />, color: "text-blue-500", bg: "bg-blue-50" },
                { field: 'need', label: 'Need', icon: <Target className="h-3 w-3" />, color: "text-red-500", bg: "bg-red-50" },
                { field: 'timeline', label: 'Timeline', icon: <Clock className="h-3 w-3" />, color: "text-purple-500", bg: "bg-purple-50" }
            ].map((item) => {
                const labelInfo = getSliderLabel(Number(data[item.field]) || 0);
                return (
                    <div key={item.field} className="space-y-1.5 p-2 rounded-md border bg-muted/20">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 overflow-hidden">
                                <div className={cn("p-1 rounded", item.bg, item.color)}>
                                    {item.icon}
                                </div>
                                <Label className="text-[10px] font-black truncate">{item.label}</Label>
                            </div>
                            <span className="text-[10px] font-black text-foreground">
                                {data[item.field] || 0}/10
                            </span>
                        </div>
                        <Slider
                            min={0}
                            max={10}
                            step={1}
                            value={[Number(data[item.field]) || 0]}
                            onValueChange={(val) => setData({ ...data, [item.field]: val[0] })}
                            className="py-0.5"
                        />
                        <input
                            value={data[`${item.field}_note`] || ""}
                            onChange={(e) => setData({ ...data, [`${item.field}_note`]: e.target.value })}
                            placeholder="Note..."
                            className="w-full text-[9px] bg-transparent border-b border-muted hover:border-primary/30 focus:border-primary outline-none py-0.5"
                        />
                    </div>
                )
            })}
        </div>
    )

    const renderCHAMPForm = () => (
        <div className="grid grid-cols-2 gap-3 py-1">
            {[
                { field: 'challenges', label: 'Challenges', icon: <AlertTriangle className="h-3 w-3" />, color: "text-orange-500", bg: "bg-orange-50" },
                { field: 'authority', label: 'Authority', icon: <UserCheck className="h-3 w-3" />, color: "text-blue-500", bg: "bg-blue-50" },
                { field: 'money', label: 'Money', icon: <DollarSign className="h-3 w-3" />, color: "text-green-500", bg: "bg-green-50" },
                { field: 'priority', label: 'Priority', icon: <Zap className="h-3 w-3" />, color: "text-yellow-500", bg: "bg-yellow-50" }
            ].map((item) => {
                const labelInfo = getSliderLabel(Number(data[item.field]) || 0);
                return (
                    <div key={item.field} className="space-y-1.5 p-2 rounded-md border bg-muted/20">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 overflow-hidden">
                                <div className={cn("p-1 rounded", item.bg, item.color)}>
                                    {item.icon}
                                </div>
                                <Label className="text-[10px] font-black truncate">{item.label}</Label>
                            </div>
                            <span className="text-[10px] font-black text-foreground">
                                {data[item.field] || 0}/10
                            </span>
                        </div>
                        <Slider
                            min={0}
                            max={10}
                            step={1}
                            value={[Number(data[item.field]) || 0]}
                            onValueChange={(val) => setData({ ...data, [item.field]: val[0] })}
                            className="py-0.5"
                        />
                        <input
                            value={data[`${item.field}_note`] || ""}
                            onChange={(e) => setData({ ...data, [`${item.field}_note`]: e.target.value })}
                            placeholder="Note..."
                            className="w-full text-[9px] bg-transparent border-b border-muted hover:border-primary/30 focus:border-primary outline-none py-0.5"
                        />
                    </div>
                )
            })}
        </div>
    )

    const latestScore = history[0]

    const renderStatusSummary = () => {
        // Calculation logic preserved
        let automated = 0;
        let bant = 0;
        let champ = 0;
        const latestByFramework: any = {};
        history.forEach(item => {
            if (!latestByFramework[item.framework_type]) {
                const scoreValue = parseFloat(item.score as any) || 0;
                latestByFramework[item.framework_type] = scoreValue;
            }
        });
        if (latestByFramework['AUTOMATED']) automated = latestByFramework['AUTOMATED'];
        if (latestByFramework['BANT']) bant = latestByFramework['BANT'];
        if (latestByFramework['CHAMP']) champ = latestByFramework['CHAMP'];
        const totalSum = automated + bant + champ;
        const activeFrameworkCount = [automated, bant, champ].filter(s => s > 0).length;
        const avgScore = activeFrameworkCount > 0 ? Math.round(totalSum / activeFrameworkCount) : 0;

        const getData = (name: string, value: number, color: string) => ({ name, value, raw: value.toString(), fill: color });
        const pieData = [
            getData('Automated', automated, '#06b6d4'),
            getData('BANT', bant, '#eab308'),
            getData('CHAMP', champ, '#ef4444')
        ].filter(d => d.value > 0);
        if (pieData.length === 0) pieData.push({ name: 'None', value: 1, raw: "0", fill: '#e5e7eb' });
        return (
            <div className="space-y-4">
                <Card className="overflow-hidden border border-primary/20 shadow-sm bg-gradient-to-br from-background to-muted/20">
                    <CardContent className="p-0">
                        {/* <div className={cn(
                            "h-1 w-full",
                            avgScore >= 80 ? "bg-red-500" : avgScore >= 40 ? "bg-yellow-500" : "bg-cyan-500"
                        )} /> */}
                        <div className="p-4">
                            <div className="flex flex-col items-center text-center space-y-3">
                                <div className="relative w-36 h-36 flex items-center justify-center">
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                        <span className="text-3xl font-black text-foreground">{avgScore}%</span>
                                        <span className="text-[8px] uppercase text-muted-foreground font-bold tracking-widest leading-tight">Avg<br />Score</span>
                                    </div>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={pieData} innerRadius={55} outerRadius={68} paddingAngle={4} dataKey="value" stroke="none">
                                                {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                                            </Pie>
                                            <Tooltip content={<CustomTooltip />} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="space-y-0.5">
                                    <h3 className={cn(
                                        "text-xl font-black uppercase tracking-tight",
                                        avgScore >= 80 ? "text-red-600" : avgScore >= 40 ? "text-yellow-600" : "text-cyan-600"
                                    )}>
                                        {avgScore >= 80 ? "Hot" : avgScore >= 40 ? "Warm" : "Cold"} Lead
                                    </h3>
                                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">Last Score: {latestScore ? new Date(latestScore.created_at).toLocaleDateString() : 'N/A'}</p>
                                </div>
                            </div>

                            <Separator className="my-4" />

                            <div className="grid grid-cols-1 gap-2">
                                {[
                                    { name: 'ICP Rules', value: automated, color: '#06b6d4', icon: <Zap className="h-3 w-3" /> },
                                    { name: 'BANT Method', value: bant, color: '#eab308', icon: <Target className="h-3 w-3" /> },
                                    { name: 'CHAMP Method', value: champ, color: '#ef4444', icon: <Award className="h-3 w-3" /> }
                                ].map((item) => (
                                    <div key={item.name} className="flex items-center justify-between px-3 py-2 rounded-lg bg-background/40 border border-border/50">
                                        <div className="flex items-center gap-3">
                                            <div className="relative w-8 h-8 flex items-center justify-center">
                                                <div className="absolute inset-0 flex items-center justify-center opacity-30 group-hover:opacity-100 transition-opacity">
                                                    <span style={{ color: item.value > 0 ? item.color : undefined }}>{item.icon}</span>
                                                </div>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie
                                                            data={[
                                                                { value: item.value, fill: item.color },
                                                                { value: Math.max(0, 100 - item.value), fill: 'rgba(0,0,0,0.05)' }
                                                            ]}
                                                            innerRadius={11}
                                                            outerRadius={14}
                                                            paddingAngle={0}
                                                            dataKey="value"
                                                            stroke="none"
                                                            startAngle={90}
                                                            endAngle={-270}
                                                        />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>
                                            <span className="text-[11px] font-bold text-muted-foreground">{item.name}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs font-black tabular-nums">{item.value === 0 ? '--' : `${item.value}%`}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 pt-4 border-t border-border/50">
                                <h5 className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-3 px-1">Framework Breakdown</h5>
                                {(() => {
                                    const latestB = history.find(i => i.framework_type === 'BANT')?.data;
                                    const latestC = history.find(i => i.framework_type === 'CHAMP')?.data;
                                    const bd: any[] = [];
                                    if (latestB) {
                                        bd.push({ k: 'Budget', v: (parseFloat(latestB.budget) || 0) / 2.5, f: '#eab308' });
                                        bd.push({ k: 'Authority', v: (parseFloat(latestB.authority) || 0) / 2.5, f: '#eab308' });
                                        bd.push({ k: 'Need', v: (parseFloat(latestB.need) || 0) / 2.5, f: '#eab308' });
                                        bd.push({ k: 'Timeline', v: (parseFloat(latestB.timeline) || 0) / 2.5, f: '#eab308' });
                                    }
                                    if (latestC) {
                                        bd.push({ k: 'Challenges', v: (parseFloat(latestC.challenges) || 0) / 2.5, f: '#ef4444' });
                                        bd.push({ k: 'Authority', v: (parseFloat(latestC.authority) || 0) / 2.5, f: '#ef4444' });
                                        bd.push({ k: 'Money', v: (parseFloat(latestC.money) || 0) / 2.5, f: '#ef4444' });
                                        bd.push({ k: 'Priority', v: (parseFloat(latestC.priority) || 0) / 2.5, f: '#ef4444' });
                                    }

                                    if (bd.length === 0) return <p className="text-[10px] text-center text-muted-foreground py-2 italic font-medium">No criteria data yet.</p>;

                                    return (
                                        <div className="h-[180px] w-full mt-2">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart
                                                    data={bd}
                                                    layout="vertical"
                                                    margin={{ top: 0, right: 20, left: -25, bottom: 0 }}
                                                    barSize={12}
                                                >
                                                    <XAxis type="number" hide domain={[0, 10]} />
                                                    <YAxis dataKey="k" type="category" width={80} axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700, fill: '#64748b' }} />
                                                    <Tooltip
                                                        cursor={{ fill: 'transparent' }}
                                                        content={({ active, payload }) => {
                                                            if (active && payload?.[0]) {
                                                                return (
                                                                    <div className="bg-background border border-border px-2 py-1 rounded shadow-lg text-[9px] font-bold">
                                                                        {payload[0].value}/10
                                                                    </div>
                                                                );
                                                            }
                                                            return null;
                                                        }}
                                                    />
                                                    <Bar dataKey="v" radius={[0, 4, 4, 0]}>
                                                        {bd.map((entry, index) => (
                                                            <Cell key={`bar-${index}`} fill={entry.f} fillOpacity={0.8} />
                                                        ))}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    );
                                })()}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <TooltipProvider>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 p-4 h-[calc(100vh-220px)] overflow-hidden">
                {/* Left Column: Summary */}
                <div className="xl:col-span-3 h-full overflow-y-auto pr-1 custom-scrollbar">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3 px-1">Overview</h4>
                    {renderStatusSummary()}
                </div>

                {/* Center Column: Active Framework Form */}
                <div className="xl:col-span-5 h-full overflow-y-auto pr-1 custom-scrollbar">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3 px-1">Framework</h4>
                    <Card className="border border-primary/20 shadow-sm overflow-hidden bg-card/40 backdrop-blur-sm">
                        <CardHeader className="bg-primary/[0.03] border-b border-primary/5 py-3 px-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <CardTitle className="text-base font-bold flex items-center gap-2">
                                        {framework} Qualification
                                    </CardTitle>
                                    <CardDescription className="text-[10px]">Assess lead criteria</CardDescription>
                                </div>
                                <Select value={framework} onValueChange={(val: any) => { setFramework(val); setData({}); }}>
                                    <SelectTrigger className="w-[100px] h-8 text-[11px] font-semibold bg-background">
                                        <SelectValue placeholder="System" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="BANT" className="text-xs">BANT</SelectItem>
                                        <SelectItem value="CHAMP" className="text-xs">CHAMP</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardHeader>
                        <CardContent className="p-4">
                            {framework === 'BANT' && renderBANTForm()}
                            {framework === 'CHAMP' && renderCHAMPForm()}

                            <Button
                                onClick={handleScoreSubmit}
                                className="w-full h-10 mt-6 text-sm font-bold bg-primary/80 hover:bg-primary/50 text-white group shadow-none"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Zap className="mr-2 h-4 w-4" />}
                                Apply Scoring
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: History Timeline */}
                <div className="xl:col-span-4 h-full overflow-y-auto pr-1 custom-scrollbar">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3 px-1 flex items-center gap-2">
                        <History className="h-3 w-3" /> History
                    </h4>
                    <Card className="border border-primary/20 shadow-sm bg-card/30 overflow-hidden flex flex-col">
                        <CardContent className="p-0 flex-1">
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center py-20 space-y-3">
                                    <Loader2 className="animate-spin h-8 w-8 text-primary/30" />
                                    <p className="text-[10px] text-muted-foreground font-medium">Loading...</p>
                                </div>
                            ) : history.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground opacity-50 px-6 text-center">
                                    <CheckCircle2 className="h-8 w-8 mb-3" />
                                    <p className="text-xs font-semibold">No History</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-border/40">
                                    {history.map((item, idx) => (
                                        <ScoringHistoryItem key={item.id} item={item} isLatest={idx === 0} />
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </TooltipProvider>
    )
}

function ScoringHistoryItem({ item, isLatest }: { item: any, isLatest?: boolean }) {
    const [isOpen, setIsOpen] = useState(false)
    const hasNotes = item.data && Object.keys(item.data).some(key => key.endsWith('_note') && item.data[key])

    return (
        <div className={cn(
            "p-3 transition-all border-l-2",
            isLatest ? "bg-primary/[0.02] border-l-primary shadow-[inset_1px_0_0_0_var(--primary)]" : "hover:bg-muted/30 border-l-transparent"
        )}>
            <div className="flex items-start justify-between">
                <div className="flex gap-2">
                    <div className={cn(
                        "mt-1 p-2 rounded-lg",
                        item.framework_type === 'AUTOMATED' ? "bg-cyan-50 text-cyan-600" :
                            item.framework_type === 'BANT' ? "bg-blue-50 text-blue-600" : "bg-red-50 text-red-600"
                    )}>
                        {item.framework_type === 'AUTOMATED' ? <Zap className="h-4 w-4" /> :
                            item.framework_type === 'BANT' ? <Target className="h-4 w-4" /> : <Award className="h-4 w-4" />}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-foreground">
                                {item.framework_type === 'AUTOMATED' ? 'ICP Rules' : `${item.framework_type} Qualification`}
                            </span>
                            {isLatest && <Badge className="h-4 px-1.5 text-[8px] bg-primary/10 text-primary border-none">Latest</Badge>}
                        </div>
                        <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
                            By {item.agent_name || "System Intelligence"} • {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                    </div>
                </div>
                <div className="text-right">
                    <div className={cn(
                        "text-sm font-black",
                        item.score >= 80 ? "text-red-600" : item.score >= 40 ? "text-yellow-600" : "text-cyan-600"
                    )}>
                        {item.score}<span className="text-[10px] ml-1 opacity-70">pts</span>
                    </div>
                    {hasNotes && (
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="text-[10px] font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 ml-auto mt-1 transition-colors"
                        >
                            {isOpen ? 'Hide Details' : 'View Details'}
                            <ChevronDown className={cn("h-3 w-3 transition-transform duration-300", isOpen && "rotate-180")} />
                        </button>
                    )}
                </div>
            </div>

            {item.framework_type === 'AUTOMATED' && item.data?.rules && (
                <div className="mt-3 ml-11 space-y-1.5">
                    {item.data.rules.map((rule: any, rIdx: number) => (
                        <div key={rIdx} className="flex items-center justify-between text-[10px] bg-muted/40 px-2 py-1 rounded">
                            <span className="text-muted-foreground font-medium">• {rule.rule_name}</span>
                            <span className="font-bold text-foreground">+{rule.points}</span>
                        </div>
                    ))}
                </div>
            )}

            {isOpen && item.framework_type !== 'AUTOMATED' && item.data && (
                <div className="mt-4 ml-11 space-y-2 animate-in slide-in-from-top-2 duration-300">
                    {Object.entries(item.data)
                        .filter(([key, value]) => key.endsWith('_note') && value)
                        .map(([key, value]) => (
                            <div key={key} className="bg-background/80 p-3 rounded-lg border border-border/50 shadow-sm">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                                        {key.replace('_note', '')}
                                    </span>
                                    <Badge variant="outline" className="h-4 px-1.5 text-[9px] font-bold bg-muted/30 border-none">
                                        {(item.data[key.replace('_note', '')] || 0) / 2.5}/10
                                    </Badge>
                                </div>
                                <p className="text-xs text-foreground/80 leading-relaxed italic border-l-2 border-primary/20 pl-3">
                                    "{value as string}"
                                </p>
                            </div>
                        ))
                    }
                </div>
            )}

            <p className="ml-11 text-[9px] text-muted-foreground/60 mt-3">
                {new Date(item.created_at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
        </div>
    )
}


function CustomTooltip({ active, payload }: any) {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-card p-3 border border-border shadow-lg rounded-lg outline-none max-w-[200px]">
                <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: data.fill }} />
                    <p className="text-sm font-semibold text-foreground">{data.name}</p>
                </div>
                <p className="text-xs text-muted-foreground font-medium whitespace-nowrap">
                    Score: <span className="text-foreground font-bold">{data.value}/100</span>
                </p>
            </div>
        );
    }
    return null;
}
