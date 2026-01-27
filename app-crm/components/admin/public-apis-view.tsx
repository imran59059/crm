"use client"

import { useState, useEffect } from "react"
import { Loader2, Copy, Check, Zap, Globe, Code2, Link as LinkIcon, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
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

    const codeExample = config?.apiUrl ? `fetch("${config.apiUrl}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    first_name: "John",
    last_name: "Doe",
    email: "john@example.com",
    phone: "+8801700000000",
    company_name: "Example Corp",
    source: "Website",
    job_title: "Sales Manager",
    industry: "Technology",
    company_size: "11-50",
    annual_revenue: "$1M - $5M",
    country: "United States",
    website: "https://example.com"
  })
})
.then(res => res.json())
.then(data => console.log("Lead created:", data));` : ""

    return (
        <div className="space-y-6 m-10">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Public APIs</h1>
                <p className="text-muted-foreground text-lg">
                    Generate and manage secure API endpoints to receive leads directly from your website.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Main Configuration Card */}
                <Card className="md:col-span-2 overflow-hidden border-2 border-blue-100 shadow-md">
                    <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Zap className="h-5 w-5 text-blue-600" />
                                <CardTitle>Lead Creation API</CardTitle>
                            </div>
                            <Button
                                onClick={handleGenerate}
                                disabled={isGenerating}
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 my-2"
                            >
                                {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {config?.apiUrl ? "Regenerate API Key" : "Generate Public API"}
                            </Button>
                        </div>
                        <CardDescription>
                            This API allows you to push new leads to your CRM without authentication.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-6">
                        {!config?.apiUrl ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 border-2 border-dashed rounded-xl border-gray-100 bg-gray-50/50">
                                <div className="bg-white p-4 rounded-full shadow-sm border border-gray-200">
                                    <Globe className="h-10 w-10 text-gray-300" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-medium">No API Key Generated</h3>
                                    <p className="text-sm text-gray-500 max-w-xs mx-auto">
                                        Click the button above to generate a unique API endpoint for your website.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="space-y-3">
                                    <label className="text-sm font-semibold flex items-center gap-2">
                                        <LinkIcon className="h-4 w-4 text-blue-500" />
                                        Your Public Endpoint URL
                                    </label>
                                    <div className="flex gap-2">
                                        <div className="flex-1 p-3 bg-gray-900 rounded-lg text-gray-100 font-mono text-sm break-all">
                                            {config.apiUrl}
                                        </div>
                                        <Button
                                            variant="outline"
                                            onClick={() => copyToClipboard(config.apiUrl!)}
                                            className="shrink-0 h-auto self-stretch border-gray-200 hover:border-blue-400 hover:bg-blue-50"
                                        >
                                            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                    <p className="text-xs text-amber-600 flex items-center gap-1 bg-amber-50 p-2 rounded border border-amber-100 italic">
                                        <Zap className="h-3 w-3 fill-amber-600" />
                                        Warning: Keep this URL private. If it's exposed, you can regenerate it to invalidate the old one.
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-semibold flex items-center gap-2">
                                        <Code2 className="h-4 w-4 text-indigo-500" />
                                        Quick Implementation (JavaScript)
                                    </label>
                                    <div className="relative group">
                                        <pre className="p-4 bg-gray-900 rounded-lg text-gray-100 text-xs overflow-x-auto border-l-4 border-indigo-500">
                                            <code>{codeExample}</code>
                                        </pre>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="absolute top-2 right-2 text-gray-400 hover:text-white"
                                            onClick={() => copyToClipboard(codeExample)}
                                        >
                                            <Copy className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </CardContent>
                    <CardFooter className="bg-gray-50/50 border-t py-4">
                        <div className="text-xs text-muted-foreground flex items-center gap-4">
                            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Status: Active</span>
                            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-blue-500" /> Method: POST</span>
                            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-indigo-500" /> Auth: None</span>
                        </div>
                    </CardFooter>
                </Card>

                {/* Info Column */}
                <div className="space-y-6">
                    <Card className="shadow-sm">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Quick Links</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <Button variant="ghost" className="w-full justify-start text-sm h-9" asChild>
                                <a href="#">
                                    <ExternalLink className="mr-2 h-4 w-4" /> API Documentation
                                </a>
                            </Button>
                            <Button variant="ghost" className="w-full justify-start text-sm h-9" asChild>
                                <a href="#">
                                    <Globe className="mr-2 h-4 w-4" /> Website Demo
                                </a>
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-900 text-white shadow-lg overflow-hidden relative">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Zap size={60} strokeWidth={3} />
                        </div>
                        <CardHeader>
                            <CardTitle className="text-lg">Need custom fields?</CardTitle>
                            <CardDescription className="text-slate-400">
                                You can add extra data like "Message" or "Service Interested".
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm border-l-2 border-blue-500 pl-4 py-1 mb-4 italic text-slate-300">
                                Go to <span className="text-blue-400 font-semibold underline cursor-pointer">Settings {">"} Custom Fields</span> to define your requirements.
                            </p>
                            <Button className="w-full bg-white text-slate-900 hover:bg-gray-100 font-bold shadow-md">
                                View Custom Fields
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
