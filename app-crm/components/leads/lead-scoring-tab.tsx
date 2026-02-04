"use client"

import { useState, useEffect } from "react"
import { Loader2, Zap, Target, DollarSign, UserCheck, Clock, AlertTriangle, History, CheckCircle2, ChevronDown } from "lucide-react"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { scoringApi, type ScoringData } from "@/lib/api/scoring"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

interface LeadScoringTabProps {
    leadId: string
    onScoreUpdate?: () => void
}

export function LeadScoringTab({ leadId, onScoreUpdate }: LeadScoringTabProps) {
    const [framework, setFramework] = useState<'BANT' | 'CHAMP' | 'MANUAL'>('BANT')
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
            await scoringApi.addScore(leadId, {
                framework_type: framework,
                data: data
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



    const renderBANTForm = () => (
        <div className="grid gap-6 py-2">
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-green-500" /> Budget</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.budget || ""}
                        onChange={(e) => setData({ ...data, budget: e.target.value })}
                        placeholder="Score (e.g. 25)"
                    />
                    <Textarea
                        value={data.budget_note || ""}
                        onChange={(e) => setData({ ...data, budget_note: e.target.value })}
                        placeholder="Add a note about budget..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><UserCheck className="h-4 w-4 text-blue-500" /> Authority</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.authority || ""}
                        onChange={(e) => setData({ ...data, authority: e.target.value })}
                        placeholder="Score (e.g. 25)"
                    />
                    <Textarea
                        value={data.authority_note || ""}
                        onChange={(e) => setData({ ...data, authority_note: e.target.value })}
                        placeholder="Add a note about authority..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><Target className="h-4 w-4 text-red-500" /> Need</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.need || ""}
                        onChange={(e) => setData({ ...data, need: e.target.value })}
                        placeholder="Score (e.g. 25)"
                    />
                    <Textarea
                        value={data.need_note || ""}
                        onChange={(e) => setData({ ...data, need_note: e.target.value })}
                        placeholder="Add a note about need..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><Clock className="h-4 w-4 text-purple-500" /> Timeline</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.timeline || ""}
                        onChange={(e) => setData({ ...data, timeline: e.target.value })}
                        placeholder="Score (e.g. 25)"
                    />
                    <Textarea
                        value={data.timeline_note || ""}
                        onChange={(e) => setData({ ...data, timeline_note: e.target.value })}
                        placeholder="Add a note about timeline..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
        </div>
    )

    const renderCHAMPForm = () => (
        <div className="grid gap-6 py-2">
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-orange-500" /> Challenges</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.challenges || ""}
                        onChange={(e) => setData({ ...data, challenges: e.target.value })}
                        placeholder="Score (e.g. 30)"
                    />
                    <Textarea
                        value={data.challenges_note || ""}
                        onChange={(e) => setData({ ...data, challenges_note: e.target.value })}
                        placeholder="Add a note about challenges..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><UserCheck className="h-4 w-4 text-blue-500" /> Authority</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.authority || ""}
                        onChange={(e) => setData({ ...data, authority: e.target.value })}
                        placeholder="Score (e.g. 20)"
                    />
                    <Textarea
                        value={data.authority_note || ""}
                        onChange={(e) => setData({ ...data, authority_note: e.target.value })}
                        placeholder="Add a note about authority..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-green-500" /> Money</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.money || ""}
                        onChange={(e) => setData({ ...data, money: e.target.value })}
                        placeholder="Score (e.g. 30)"
                    />
                    <Textarea
                        value={data.money_note || ""}
                        onChange={(e) => setData({ ...data, money_note: e.target.value })}
                        placeholder="Add a note about money..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2"><Zap className="h-4 w-4 text-yellow-500" /> Priority</Label>
                <div className="space-y-2">
                    <Input
                        type="number"
                        min="0"
                        max="100"
                        value={data.priority || ""}
                        onChange={(e) => setData({ ...data, priority: e.target.value })}
                        placeholder="Score (e.g. 20)"
                    />
                    <Textarea
                        value={data.priority_note || ""}
                        onChange={(e) => setData({ ...data, priority_note: e.target.value })}
                        placeholder="Add a note about priority..."
                        className="h-20 min-h-[80px]"
                    />
                </div>
            </div>
        </div>
    )

    const latestScore = history[0]

    const renderPieChart = () => {
        // Extract latest scores
        let automated = 0;
        let bant = 0;
        let champ = 0;

        // Group by framework to find latest
        const latestByFramework: any = {};
        history.forEach(item => {
            if (!latestByFramework[item.framework_type]) {
                latestByFramework[item.framework_type] = item.score;
            }
        });

        if (latestByFramework['AUTOMATED']) automated = latestByFramework['AUTOMATED'];
        if (latestByFramework['BANT']) bant = latestByFramework['BANT'];
        if (latestByFramework['CHAMP']) champ = latestByFramework['CHAMP'];

        const totalSum = automated + bant + champ;

        // Dynamic Denominator: Divide by number of frameworks that have a score
        const activeFrameworkCount = [automated, bant, champ].filter(s => s > 0).length;
        const avgScore = activeFrameworkCount > 0 ? Math.round(totalSum / activeFrameworkCount) : 0;

        // Calculate raw points display
        const getData = (name: string, value: number, color: string) => ({
            name,
            value, // Absolute value for chart sizing
            raw: value.toString(),
            fill: color
        });

        const pieData = [
            getData('Automated', automated, '#06b6d4'), // Cyan
            getData('BANT', bant, '#eab308'),      // Yellow
            getData('CHAMP', champ, '#ef4444')     // Red
        ].filter(d => d.value > 0);

        // Fallback for empty chart
        if (pieData.length === 0) {
            pieData.push({ name: 'None', value: 1, raw: "0", fill: '#e5e7eb' });
        }

        return (
            <Card className={cn(
                "border-l-4 shadow-sm",
                avgScore >= 80 ? "border-l-red-500 bg-red-50/30" :
                    avgScore >= 40 ? "border-l-yellow-500 bg-yellow-50/30" :
                        "border-l-cyan-500 bg-cyan-50/30"
            )}>
                <CardContent className="py-6 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-1 md:w-1/2">
                        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Current Status</p>
                        <h3 className={cn(
                            "text-2xl font-bold uppercase",
                            avgScore >= 80 ? "text-red-700" :
                                avgScore >= 40 ? "text-yellow-700" :
                                    "text-cyan-700"
                        )}>
                            {avgScore >= 80 ? "Hot Lead" :
                                avgScore >= 40 ? "Warm Lead" :
                                    "Cold Lead"}
                        </h3>
                        <div className="mt-4 space-y-2">
                            {pieData.filter(d => d.name !== 'None').map((entry) => (
                                <div key={entry.name} className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.fill }} />
                                        <span className="text-gray-600">{entry.name}</span>
                                    </div>
                                    <span className="font-semibold text-gray-900">{entry.raw}/100</span>
                                </div>
                            ))}
                            {pieData.length === 1 && pieData[0].name === 'None' && (
                                <p className="text-xs text-gray-400 italic">No score data available.</p>
                            )}
                        </div>
                    </div>

                    <div className="relative w-40 h-40 flex items-center justify-center">
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                            <span className="text-2xl font-bold text-gray-900">{avgScore}%</span>
                            <span className="text-[10px] uppercase text-gray-500 font-medium">Avg Score</span>
                        </div>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={2}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <Tooltip content={<CustomTooltip />} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-4">
            <div className="space-y-6">
                {latestScore && renderPieChart()}

                <Card className="border-2 border-blue-50 shadow-sm overflow-hidden">
                    <CardHeader className="bg-blue-50/50 py-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-lg">Apply Scoring Framework</CardTitle>
                                <CardDescription>Select a system to qualify this lead.</CardDescription>
                            </div>
                            <Select value={framework} onValueChange={(val: any) => { setFramework(val); setData({}); }}>
                                <SelectTrigger className="w-[140px] h-9 bg-white">
                                    <SelectValue placeholder="Framework" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="BANT">BANT</SelectItem>
                                    <SelectItem value="CHAMP">CHAMP</SelectItem>
                                    <SelectItem value="MANUAL">Manual</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {framework === 'BANT' && renderBANTForm()}
                        {framework === 'CHAMP' && renderCHAMPForm()}
                        {framework === 'MANUAL' && (
                            <div className="py-8 text-center border-2 border-dashed rounded-lg bg-gray-50/50">
                                <Target className="h-8 w-8 mx-auto text-gray-300 mb-2" />
                                <p className="text-sm text-gray-500">Manual scorecard coming soon.</p>
                            </div>
                        )}

                        <Button
                            onClick={handleScoreSubmit}
                            className="w-full mt-6 bg-blue-600 hover:bg-blue-700 font-semibold"
                            disabled={isSubmitting || framework === 'MANUAL'}
                        >
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Zap className="mr-2 h-4 w-4" />}
                            {latestScore ? "Update Score" : "Calculate & Save Score"}
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-6">
                <Card className="h-full border border-gray-100 shadow-sm flex flex-col">
                    <CardHeader className="py-4 border-b">
                        <div className="flex items-center gap-2">
                            <History className="h-5 w-5 text-gray-500" />
                            <CardTitle className="text-lg">Scoring History</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 flex-1 overflow-auto max-h-[500px]">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin h-8 w-8 text-blue-600" /></div>
                        ) : history.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                                <CheckCircle2 className="h-10 w-10 mb-2 opacity-20" />
                                <p>No scoring history yet.</p>
                            </div>
                        ) : (
                            <div className="divide-y">
                                {history.map((item, idx) => (
                                    <ScoringHistoryItem key={item.id} item={item} />
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

function ScoringHistoryItem({ item }: { item: any }) {
    const [isOpen, setIsOpen] = useState(false)
    const hasNotes = item.data && Object.keys(item.data).some(key => key.endsWith('_note') && item.data[key])

    return (
        <div className="p-4 hover:bg-gray-50 transition-colors">
            <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">
                        {item.framework_type === 'AUTOMATED' ? 'Automated Rules' : `${item.framework_type} Qualification`}
                    </span>
                    {hasNotes && (
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="text-gray-400 hover:text-gray-600 focus:outline-none"
                            title="Toggle Notes"
                        >
                            <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
                        </button>
                    )}
                </div>
                <Badge variant="secondary" className={cn(
                    item.score >= 80 ? "bg-red-100 text-red-700" :
                        item.score >= 40 ? "bg-yellow-100 text-yellow-700" :
                            "bg-cyan-100 text-cyan-700"
                )}>
                    {item.score} pts
                </Badge>
            </div>

            {item.framework_type === 'AUTOMATED' && item.data?.rules && (
                <div className="text-[10px] text-gray-400 mb-2 space-y-0.5 border-l-2 border-gray-100 pl-2 ml-1">
                    {item.data.rules.map((rule: any, rIdx: number) => (
                        <div key={rIdx} className="flex items-center justify-between">
                            <span>• {rule.rule_name}</span>
                            <span className="font-medium text-gray-500">+{rule.points}</span>
                        </div>
                    ))}
                </div>
            )}

            {isOpen && item.framework_type !== 'AUTOMATED' && item.data && (
                <div className="mt-2 mb-2 text-xs text-gray-500 space-y-1 animate-in slide-in-from-top-1 duration-200">
                    {Object.entries(item.data)
                        .filter(([key, value]) => key.endsWith('_note') && value)
                        .map(([key, value]) => (
                            <div key={key} className="bg-gray-50 p-2 rounded border border-gray-100">
                                <span className="font-semibold text-gray-600 capitalize mr-1">
                                    {key.replace('_note', '')}:
                                </span>
                                <span className="italic">{value as string}</span>
                            </div>
                        ))
                    }
                </div>
            )}

            <div className="flex items-center justify-between text-xs text-gray-500">
                <span>By {item.agent_name || "System"}</span>
                <span>{new Date(item.created_at).toLocaleString()}</span>
            </div>
        </div>
    )
}

function Badge({ children, className, variant = "default" }: any) {
    return (
        <span className={cn(
            "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
            className
        )}>
            {children}
        </span>
    )
}

function CustomTooltip({ active, payload }: any) {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-white p-3 border border-gray-100 shadow-lg rounded-lg outline-none max-w-[200px]">
                <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: data.fill }} />
                    <p className="text-sm font-semibold text-gray-700">{data.name}</p>
                </div>
                <p className="text-xs text-gray-500 font-medium whitespace-nowrap">
                    Score: <span className="text-gray-900 font-bold">{data.value}/100</span>
                </p>
            </div>
        );
    }
    return null;
}
