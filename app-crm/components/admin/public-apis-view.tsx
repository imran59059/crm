"use client"

import { useState, useEffect } from "react"
import { Loader2, Copy, Check, Zap, Globe, Code2, Link as LinkIcon, ExternalLink, Headphones, MessageSquare, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { configApi, type PublicApiConfig } from "@/lib/api/config"
import { cn } from "@/lib/utils"

export function PublicApisView() {
    const [config, setConfig] = useState<PublicApiConfig | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isGenerating, setIsGenerating] = useState(false)
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        fetchConfig()
    }, [])

    const fetchConfig = async () => {
        try {
            setIsLoading(true)
            const response = await configApi.getPublicApiConfig()
            setConfig(response.data)
        } catch (error) {
            console.error("Failed to load public API config:", error)
            toast.error("Failed to load public API settings")
        } finally {
            setIsLoading(false)
        }
    }

    const handleGenerate = async () => {
        try {
            setIsGenerating(true)
            const response = await configApi.generatePublicApiKey()
            setConfig(response.data)
            toast.success("Public API Key generated successfully!")
        } catch (error) {
            console.error("Failed to generate public API key:", error)
            toast.error("Failed to generate API key")
        } finally {
            setIsGenerating(false)
        }
    }

    const copyToClipboard = async (text: string) => {
        if (!navigator.clipboard) {
            toast.error("Clipboard not supported");
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast.success("URL copied to clipboard");
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error(err);
            toast.error("Failed to copy");
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        )
    }

    // Lead API URL is usually something like http://api.example.com/api/leads/public/KEY
    // We need to derive Support Ticket API URL from the same key
    const getBaseUrl = () => {
        if (!config?.apiUrl) return "";
        return config.apiUrl.split("/api/leads/public/")[0];
    }

    const leadApiUrl = config?.apiUrl || "";
    const ticketApiUrl = config?.public_api_key ? `${getBaseUrl()}/api/support/public/${config.public_api_key}` : "";

    const leadCodeExample = `fetch("${leadApiUrl}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    first_name: "John",
    last_name: "Doe",
    email: "john@example.com",
    company_name: "Example Corp",
    source: "Website Landing Page"
  })
}).then(res => res.json());`;

    const ticketCodeExample = `fetch("${ticketApiUrl}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: "John Doe",
    email: "john@example.com",
    subject: "Problem with my order",
    description: "I haven't received my package yet.",
    category: "Support",
    priority: "high"
  })
}).then(res => res.json());`;

    return (
        <div className="space-y-8 m-10">
            <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <div className="bg-blue-600 p-2 rounded-xl">
                            <Zap className="h-6 w-6 text-white" />
                        </div>
                        <h1 className="text-3xl font-black tracking-tight text-slate-900">Public APIs</h1>
                    </div>
                    <p className="text-slate-500 text-lg max-w-2xl">
                        Generate secure endpoints to receive leads and support tickets directly from your external websites or apps.
                    </p>
                </div>
            </div>

            <Tabs defaultValue="leads" className="flex flex-col md:flex-row gap-0 bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 overflow-hidden border border-slate-100 min-h-[600px]">
                <div className="w-full md:w-[280px] bg-slate-50 border-r border-slate-100 p-8 flex flex-col gap-10">
                    <div className="space-y-6">
                        <div className="px-2">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">Available APIs</h3>
                            <TabsList className="flex flex-col h-auto bg-transparent border-none p-0 space-y-2">
                                <TabsTrigger 
                                    value="leads" 
                                    className="w-full justify-start gap-3 px-4 py-3.5 rounded-2xl data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-md hover:bg-white/50 transition-all text-slate-600 font-bold border border-transparent"
                                >
                                    <Zap className="h-4 w-4" />
                                    Leads API
                                </TabsTrigger>
                                <TabsTrigger 
                                    value="tickets" 
                                    className="w-full justify-start gap-3 px-4 py-3.5 rounded-2xl data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-md hover:bg-white/50 transition-all text-slate-600 font-bold border border-transparent"
                                >
                                    <Headphones className="h-4 w-4" />
                                    Support Tickets
                                </TabsTrigger>
                                
                                <div className="pt-4 px-2">
                                    <div className="h-px bg-slate-200 w-full mb-4 opacity-50" />
                                    <p className="text-[10px] font-medium text-slate-400 italic">More coming soon...</p>
                                </div>
                            </TabsList>
                        </div>
                    </div>
                </div>
                <div className="flex-1 bg-white p-6 md:p-12 overflow-y-auto">
                    <div className="w-full md:w-auto shrink-0">
                            <Button
                                onClick={handleGenerate}
                                disabled={isGenerating}
                                className="w-full bg-blue-600 text-white hover:bg-blue-700 h-10 font-black text-[10px] uppercase tracking-widest transition-all rounded-xl shadow-lg shadow-black/20 px-6"
                            >
                                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Rotate API Key"}
                            </Button>
                </div>
                    <TabsContent value="leads" className="m-0 focus-visible:outline-none">
                        <ApiDetailCard 
                            title="Lead Creation Pipeline"
                            description="Automatically create leads in your CRM from website contact forms or landing pages."
                            endpoint={leadApiUrl}
                            code={leadCodeExample}
                            fields={[
                                { name: "first_name", type: "string", required: true },
                                { name: "last_name", type: "string", required: false },
                                { name: "email", type: "string", required: true },
                                { name: "phone", type: "string", required: false },
                                { name: "company_name", type: "string", required: false },
                                { name: "source", type: "string", required: false }
                            ]}
                            copyAction={copyToClipboard}
                        />
                    </TabsContent>

                    <TabsContent value="tickets" className="m-0 focus-visible:outline-none">
                        <ApiDetailCard 
                            title="Customer Support Bridge"
                            description="Allow customers to submit support tickets directly from your app's help section."
                            endpoint={ticketApiUrl}
                            code={ticketCodeExample}
                            fields={[
                                { name: "name", type: "string", required: true },
                                { name: "email", type: "string", required: true },
                                { name: "subject", type: "string", required: true },
                                { name: "description", type: "string", required: false },
                                { name: "category", type: "string", required: false },
                                { name: "priority", type: "string", required: false }
                            ]}
                            copyAction={copyToClipboard}
                        />
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    )
}

function ApiDetailCard({ title, description, endpoint, code, fields, copyAction }: any) {
    return (
        <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2rem] overflow-hidden">
            <CardHeader className="bg-white border-b border-slate-50 p-8">
                <div className="flex items-center gap-3 mb-2">
                    <div className="bg-blue-50 p-2 rounded-lg">
                        <Code2 className="h-5 w-5 text-blue-600" />
                    </div>
                    <CardTitle className="text-xl font-black text-slate-800">{title}</CardTitle>
                </div>
                <CardDescription className="text-slate-500 text-base">
                    {description}
                </CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
                {!endpoint ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 bg-slate-50 rounded-[1.5rem]">
                        <ShieldCheck className="h-12 w-12 text-slate-300" />
                        <div>
                            <h3 className="text-lg font-bold text-slate-700">API Access Disabled</h3>
                            <p className="text-sm text-slate-500">Please generate a Public API Key from the left menu.</p>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="space-y-4">
                            <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">API Endpoint</h4>
                            <div className="flex gap-2">
                                <div className="flex-1 p-4 bg-slate-900 rounded-2xl text-blue-400 font-mono text-sm break-all border border-slate-800 shadow-inner">
                                    <span className="text-emerald-400 mr-2">POST</span>
                                    {endpoint}
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={() => copyAction(endpoint)}
                                    className="shrink-0 h-auto rounded-2xl border-slate-200 hover:bg-slate-50 px-6"
                                >
                                    <Copy className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div className="space-y-4">
                                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Payload Structure</h4>
                                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 overflow-hidden">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-left border-b border-slate-200">
                                                <th className="pb-3 font-bold text-slate-700">Field</th>
                                                <th className="pb-3 font-bold text-slate-700">Type</th>
                                                <th className="pb-3 text-right font-bold text-slate-700">Required</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200">
                                            {fields.map((field: any) => (
                                                <tr key={field.name} className="group hover:bg-white/50 transition-colors">
                                                    <td className="py-3 font-mono text-blue-600">{field.name}</td>
                                                    <td className="py-3 text-slate-500">{field.type}</td>
                                                    <td className="py-3 text-right">
                                                        {field.required ? (
                                                            <span className="text-[10px] font-black uppercase bg-red-50 text-red-500 px-2 py-0.5 rounded">Yes</span>
                                                        ) : (
                                                            <span className="text-[10px] font-black uppercase bg-slate-100 text-slate-400 px-2 py-0.5 rounded">No</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Implementation Example</h4>
                                <div className="relative group">
                                    <pre className="p-6 bg-slate-900 rounded-2xl text-slate-300 text-xs overflow-x-auto border border-slate-800 shadow-2xl">
                                        <code>{code}</code>
                                    </pre>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="absolute top-4 right-4 text-slate-500 hover:text-white"
                                        onClick={() => copyAction(code)}
                                    >
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </CardContent>
            <CardFooter className="bg-slate-50/50 border-t border-slate-100 p-6">
                <div className="flex items-center gap-6 text-xs text-slate-400 font-bold uppercase tracking-wider">
                    <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-emerald-500" /> Secure Connection</span>
                    <span className="flex items-center gap-2 border-l border-slate-200 pl-6"><MessageSquare size={14} className="text-blue-500" /> JSON Format</span>
                </div>
            </CardFooter>
        </Card>
    );
}
