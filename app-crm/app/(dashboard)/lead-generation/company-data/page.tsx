"use client"

import { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
    Building2,
    Sparkles,
    Search,
    Database,
    Plus,
    Trash2,
    Check,
    ExternalLink,
    Lock,
    Loader2,
    SlidersHorizontal,
    FileCode,
    Users,
    Layers,
    HelpCircle,
    TrendingUp,
    MapPin,
    Calendar,
    AlertCircle,
    Eye,
    EyeOff,
    ChevronDown,
    ArrowUpDown,
    Settings,
    Share2,
    Workflow,
    Sparkle,
    Link as LinkIcon,
    Briefcase,
    Facebook,
    Twitter,
    PlusCircle,
    Info,
    Mail,
    Phone,
    ArrowLeft,
    Linkedin
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "sonner"
import { useUsers } from "@/hooks/queries/use-users"
import { useImportLeads } from "@/hooks/queries/use-leads"
import { apiClient } from "@/lib/api/client"

interface CompanyProfile {
    id: string
    name: string
    display_name: string
    logo_color: string
    logo_letter: string
    size: string
    employee_count: number
    founded: number
    industry: string
    location: {
        locality: string
        region: string
        country: string
        continent?: string
        postal_code?: string
        street_address?: string
        name?: string
    }
    website: string
    linkedin_url: string
    twitter_url: string
    facebook_url: string
    headline: string
    type: string
    inferred_revenue: string
    growth_rate_12m: string
    isSaved?: boolean
    industry_v2?: string
    naics?: any[]
    sic?: any[]
    linkedin_id?: string
    linkedin_slug?: string
    profiles?: string[]
    ticker?: string
    mic_exchange?: string
    summary?: string
    tags?: string[]
    alternative_names?: string[]
    alternative_domains?: string[]
    affiliated_profiles?: string[]
    total_funding_raised?: number | string | null
    latest_funding_stage?: string | null
    last_funding_date?: string | null
    employee_count_by_country?: Record<string, number>
    funding_stages?: string[]
    number_funding_rounds?: number
}

const initialMockCompanies: CompanyProfile[] = []

export default function LeadGenerationPage() {
    const router = useRouter()
    const { data: users = [] } = useUsers()
    const importLeadsMutation = useImportLeads()

    const [showFilters, setShowFilters] = useState(true)
    const [activeTab, setActiveTab] = useState<"total" | "net_new" | "saved">("total")
    const [pageSize, setPageSize] = useState<number>(10)
    const [isScrolled, setIsScrolled] = useState(false)

    // 9 Categories Filter States
    // 1. Company Identity
    const [canonicalName, setCanonicalName] = useState("")
    const [displayName, setDisplayName] = useState("")
    const [alternativeNames, setAlternativeNames] = useState<string[]>([])
    const [altNameInput, setAltNameInput] = useState("")
    const [companyType, setCompanyType] = useState("")

    // 2. Location
    const [fullLocation, setFullLocation] = useState("")
    const [locality, setLocality] = useState("")
    const [region, setRegion] = useState("")
    const [country, setCountry] = useState("")
    const [continent, setContinent] = useState("")
    const [postalCode, setPostalCode] = useState("")
    const [locations, setLocations] = useState<string[]>([])
    const [locationInput, setLocationInput] = useState("")

    // 3. Industry
    const [industry, setIndustry] = useState("")
    const [industryV2, setIndustryV2] = useState("")
    const [naicsCode, setNaicsCode] = useState("")
    const [sicCode, setSicCode] = useState("")

    // 4. Company Size
    const [selectedSizes, setSelectedSizes] = useState<string[]>([])
    const [minEmployees, setMinEmployees] = useState("")
    const [employeeCountry, setEmployeeCountry] = useState("")
    const [growthRate12m, setGrowthRate12m] = useState("")

    // 5. Business Info
    const [websiteDomain, setWebsiteDomain] = useState("")
    const [foundedYear, setFoundedYear] = useState("")
    const [inferredRevenue, setInferredRevenue] = useState("")
    const [stockTicker, setStockTicker] = useState("")
    const [micExchange, setMicExchange] = useState("")
    const [ultimateParent, setUltimateParent] = useState("")

    // 6. Social Presence
    const [linkedinUrl, setLinkedinUrl] = useState("")
    const [linkedinSlug, setLinkedinSlug] = useState("")
    const [linkedinId, setLinkedinId] = useState("")
    const [twitterUrl, setTwitterUrl] = useState("")
    const [facebookUrl, setFacebookUrl] = useState("")

    // 7. Funding
    const [totalFunding, setTotalFunding] = useState("")
    const [fundingStage, setFundingStage] = useState("")
    const [lastFundingDate, setLastFundingDate] = useState("")
    const [fundingRounds, setFundingRounds] = useState("")

    // 8. Technologies/Tags
    const [tags, setTags] = useState<string[]>([])
    const [tagInput, setTagInput] = useState("")
    const [altDomains, setAltDomains] = useState<string[]>([])
    const [altDomainInput, setAltDomainInput] = useState("")
    const [techKeywords, setTechKeywords] = useState("")

    // 9. Miscellaneous
    const [datasetVersion, setDatasetVersion] = useState("")
    const [affiliatedEntities, setAffiliatedEntities] = useState("")
    const [subsidiaries, setSubsidiaries] = useState("")

    // Lead Gen action states
    const [selectedCompanyIds, setSelectedCompanyIds] = useState<string[]>([])
    const [leadOwnerId, setLeadOwnerId] = useState("")
    const [leadSource, setLeadSource] = useState("PDL Search Engine")
    const [companies, setCompanies] = useState<CompanyProfile[]>(initialMockCompanies)
    const [isSearching, setIsSearching] = useState(false)
    const [selectedDrawerCompany, setSelectedDrawerCompany] = useState<CompanyProfile | null>(null)

    // Active filters count calculation
    const activeFiltersCount = useMemo(() => {
        let count = 0
        if (canonicalName) count++
        if (displayName) count++
        count += alternativeNames.length
        if (companyType) count++

        if (fullLocation) count++
        if (locality) count++
        if (region) count++
        if (country) count++
        if (continent) count++
        if (postalCode) count++
        count += locations.length

        if (industry) count++
        if (industryV2) count++
        if (naicsCode) count++
        if (sicCode) count++

        count += selectedSizes.length
        if (minEmployees) count++
        if (employeeCountry) count++
        if (growthRate12m) count++

        if (websiteDomain) count++
        if (foundedYear) count++
        if (inferredRevenue) count++
        if (stockTicker) count++
        if (micExchange) count++
        if (ultimateParent) count++

        if (linkedinUrl) count++
        if (linkedinSlug) count++
        if (linkedinId) count++
        if (twitterUrl) count++
        if (facebookUrl) count++

        if (totalFunding) count++
        if (fundingStage) count++
        if (lastFundingDate) count++
        if (fundingRounds) count++

        count += tags.length
        count += altDomains.length
        if (techKeywords) count++

        if (datasetVersion) count++
        if (affiliatedEntities) count++
        if (subsidiaries) count++

        return count
    }, [
        canonicalName, displayName, alternativeNames, companyType,
        fullLocation, locality, region, country, continent, postalCode, locations,
        industry, industryV2, naicsCode, sicCode,
        selectedSizes, minEmployees, employeeCountry, growthRate12m,
        websiteDomain, foundedYear, inferredRevenue, stockTicker, micExchange, ultimateParent,
        linkedinUrl, linkedinSlug, linkedinId, twitterUrl, facebookUrl,
        totalFunding, fundingStage, lastFundingDate, fundingRounds,
        tags, altDomains, techKeywords,
        datasetVersion, affiliatedEntities, subsidiaries
    ])

    // Clear all filters handler
    const handleClearFilters = () => {
        setCanonicalName("")
        setDisplayName("")
        setAlternativeNames([])
        setCompanyType("")
        setFullLocation("")
        setLocality("")
        setRegion("")
        setCountry("")
        setContinent("")
        setPostalCode("")
        setLocations([])
        setIndustry("")
        setIndustryV2("")
        setNaicsCode("")
        setSicCode("")
        setSelectedSizes([])
        setMinEmployees("")
        setEmployeeCountry("")
        setGrowthRate12m("")
        setWebsiteDomain("")
        setFoundedYear("")
        setInferredRevenue("")
        setStockTicker("")
        setMicExchange("")
        setUltimateParent("")
        setLinkedinUrl("")
        setLinkedinSlug("")
        setLinkedinId("")
        setTwitterUrl("")
        setFacebookUrl("")
        setTotalFunding("")
        setFundingStage("")
        setLastFundingDate("")
        setFundingRounds("")
        setTags([])
        setAltDomains([])
        setTechKeywords("")
        setDatasetVersion("")
        setAffiliatedEntities("")
        setSubsidiaries("")
        toast.info("All target search filters cleared")
    }

    // Simulated PDL Search Execution
    const triggerSearch = async () => {
        setIsSearching(true)

        const isFundingFilterActive = !!(totalFunding || fundingStage || lastFundingDate || fundingRounds);
        const serviceName = isFundingFilterActive ? "ADVANCED_FILTER_SEARCH" : "COMPANY_SEARCH";

        try {
            const response = await apiClient.post<any>('/companies/search', { sql: compiledSQL, size: pageSize, service_name: serviceName })

            if (isFundingFilterActive) {
                window.dispatchEvent(new Event('credit-balance-updated'));
            }

            if (response.success && response.data) {
                const mappedCompanies: CompanyProfile[] = response.data.map((c: any) => {
                    const firstLetter = (c.display_name || c.name || "C").charAt(0).toUpperCase()
                    const colors = [
                        "bg-red-500 text-white",
                        "bg-amber-500 text-black",
                        "bg-blue-600 text-white",
                        "bg-teal-600 text-white",
                        "bg-rose-600 text-white",
                        "bg-lime-600 text-white",
                    ]
                    const randomColor = colors[Math.floor(Math.random() * colors.length)]

                    return {
                        id: c.id || Math.random().toString(),
                        name: c.name || "",
                        display_name: c.display_name || c.name || "Unnamed Company",
                        logo_color: randomColor,
                        logo_letter: firstLetter,
                        size: c.size || "1-10",
                        employee_count: c.employee_count || 0,
                        founded: c.founded || 0,
                        industry: c.industry || "Unknown",
                        location: {
                            locality: c.location?.locality || "",
                            region: c.location?.region || "",
                            country: c.location?.country || "",
                            continent: c.location?.continent || "",
                            postal_code: c.location?.postal_code || "",
                            street_address: c.location?.street_address || "",
                            name: c.location?.name || ""
                        },
                        website: c.website || "",
                        linkedin_url: c.linkedin_url || "",
                        twitter_url: c.twitter_url || "",
                        facebook_url: c.facebook_url || "",
                        headline: c.headline || "",
                        type: c.type || "private",
                        inferred_revenue: c.inferred_revenue || "Unknown",
                        growth_rate_12m: c.employee_growth_rate_12m || "0%",
                        industry_v2: c.industry_v2 || "",
                        naics: c.naics || [],
                        sic: c.sic || [],
                        linkedin_id: c.linkedin_id || "",
                        linkedin_slug: c.linkedin_slug || "",
                        profiles: c.profiles || [],
                        ticker: c.ticker || "",
                        mic_exchange: c.mic_exchange || "",
                        summary: c.summary || "",
                        tags: c.tags || [],
                        alternative_names: c.alternative_names || [],
                        alternative_domains: c.alternative_domains || [],
                        affiliated_profiles: c.affiliated_profiles || [],
                        total_funding_raised: c.total_funding_raised || null,
                        latest_funding_stage: c.latest_funding_stage || null,
                        last_funding_date: c.last_funding_date || null
                    }
                })
                setCompanies(mappedCompanies)
                toast.success(`Search completed. Found ${response.total || mappedCompanies.length} companies.`)
            } else {
                toast.error(response.message || "Failed to search companies")
            }
        } catch (error: any) {
            console.error("Search failed:", error)
            toast.error(error.message || "Failed to fetch search results")
            if (isFundingFilterActive) {
                window.dispatchEvent(new Event('credit-balance-updated')); // in case of refund
            }
        } finally {
            setIsSearching(false)
        }
    }

    // Import Leads logic
    const handleBulkImport = () => {
        if (selectedCompanyIds.length === 0) {
            toast.error("Please select at least one company to export")
            return
        }

        const selectedList = companies.filter(c => selectedCompanyIds.includes(c.id))

            const leadsToImport = selectedList.map(c => {
                const parts = c.display_name.split(" ")
                return {
                    first_name: parts[0] || "Contact",
                    last_name: parts.slice(1).join(" ") || "Representative",
                    email: `info@${c.website}`,
                    company_name: c.display_name,
                    company_size: c.size,
                    industry: c.industry,
                    country: c.location.country,
                    website: `https://${c.website}`,
                    source: leadSource,
                    owner_id: leadOwnerId || undefined
                }
            })

            importLeadsMutation.mutate(leadsToImport, {
                onSuccess: () => {
                    setCompanies(prev => prev.map(c =>
                        selectedCompanyIds.includes(c.id) ? { ...c, isSaved: true } : c
                    ))
                    setSelectedCompanyIds([])
                }
            })
        }

        const handleSaveSingle = (companyId: string) => {
            const comp = companies.find(c => c.id === companyId)
            if (!comp) return

            const lead = {
                first_name: comp.display_name,
                last_name: "Representative",
                email: `info@${comp.website}`,
                company_name: comp.display_name,
                company_size: comp.size,
                industry: comp.industry,
                country: comp.location.country,
                website: `https://${comp.website}`,
                source: leadSource,
                owner_id: leadOwnerId || undefined
            }

            importLeadsMutation.mutate([lead], {
                onSuccess: () => {
                    setCompanies(prev => prev.map(c =>
                        c.id === companyId ? { ...c, isSaved: true } : c
                    ))
                }
            })
        }

        // SQL Query representation builder
        const compiledSQL = useMemo(() => {
            const conditions: string[] = []
            if (canonicalName) conditions.push(`name LIKE '%${canonicalName}%'`)
            if (displayName) conditions.push(`display_name LIKE '%${displayName}%'`)
            if (companyType) conditions.push(`type = '${companyType}'`)
            if (country) conditions.push(`location.country = '${country}'`)
            if (locality) conditions.push(`location.locality = '${locality}'`)
            if (industry) conditions.push(`industry = '${industry}'`)
            if (selectedSizes.length > 0) {
                conditions.push(`size IN (${selectedSizes.map(s => `'${s}'`).join(", ")})`)
            }
            if (websiteDomain) conditions.push(`website = '${websiteDomain}'`)
            if (inferredRevenue) conditions.push(`inferred_revenue = '${inferredRevenue}'`)
            if (totalFunding) conditions.push(`total_funding_raised > '${totalFunding}'`)

            return `SELECT * FROM company${conditions.length > 0 ? ` WHERE ${conditions.join(" AND ")};` : ";"}`
        }, [canonicalName, displayName, companyType, country, locality, industry, selectedSizes, websiteDomain, inferredRevenue, totalFunding])

        // Format helpers for search data columns
        const formatFunding = (val: any) => {
            if (val === null || val === undefined) return "N/A"
            if (typeof val === 'number') {
                if (val >= 1.0e9) return `$${(val / 1.0e9).toFixed(1)}B`
                if (val >= 1.0e6) return `$${(val / 1.0e6).toFixed(1)}M`
                if (val >= 1.0e3) return `$${(val / 1.0e3).toFixed(1)}K`
                return `$${val}`
            }
            return String(val)
        }

        const formatNAICS = (naics: any[]) => {
            if (!naics || naics.length === 0) return "N/A"
            return naics.map(n => `${n.naics_code || ""}${n.sector ? ` (${n.sector})` : ""}`).join(", ")
        }

        const formatSIC = (sic: any[]) => {
            if (!sic || sic.length === 0) return "N/A"
            return sic.map(s => `${s.sic_code || ""}${s.industry_sector ? ` (${s.industry_sector})` : ""}`).join(", ")
        }

        const formatAltNames = (names: string[]) => {
            if (!names || names.length === 0) return "N/A"
            return names.join(", ")
        }


        return (
            <TooltipProvider delayDuration={0}>
            <div className="flex flex-col h-[calc(100vh-48px)] bg-background text-foreground overflow-hidden">
                {/* Top Header */}
                <div className="flex items-center justify-between px-6 pt-2.5 bg-card/60 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                        <Tabs value="companies" onValueChange={(v) => { if (v === 'people') router.push('/lead-generation/person-data'); }}>
                            <TabsList className="grid w-64 grid-cols-2 h-8">
                                <TabsTrigger value="companies" className="text-xs">Company Data</TabsTrigger>
                                <TabsTrigger value="people" className="text-xs">Person Data</TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    <div className="flex items-center gap-3">
                        <Select value={leadOwnerId} onValueChange={setLeadOwnerId}>
                            <SelectTrigger className="w-[160px] text-xs !h-6 border border-primary/40 rounded-xs">
                                <SelectValue placeholder="Assign Lead Owner" />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map((u: any) => (
                                    <SelectItem key={u.id} value={u.id} className="text-xs">
                                        {u.first_name} {u.last_name || ""}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <div className="flex gap-2">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    className="h-6 rounded-xs text-xs font-bold bg-primary hover:bg-primary/95 flex items-center gap-1"
                                    onClick={handleBulkImport}
                                    disabled={selectedCompanyIds.length === 0 || importLeadsMutation.isPending}
                                >
                                    {importLeadsMutation.isPending ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Database className="h-3.5 w-3.5" />
                                    )}
                                    Export ({selectedCompanyIds.length})
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="flex items-center gap-1.5 border border-primary/20 bg-background text-foreground shadow-lg">
                                <Database className="h-3.5 w-3.5 text-primary" />
                                <p>Exporting costs <strong>1 credit</strong> per company.</p>
                            </TooltipContent>
                        </Tooltip>
                        </div>
                    </div>
                </div>

                {/* Apollo Action Bar */}
                <div className="flex flex-wrap items-center justify-between border-b px-6 py-1.5 bg-card/30 gap-4">
                    <div className="flex items-center gap-3">
                        <Select value="default" onValueChange={() => { }}>
                            <SelectTrigger className="w-[140px] text-xs h-8 border-none bg-transparent hover:bg-muted font-semibold shadow-none">
                                <SelectValue placeholder="Default view" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="default" className="text-xs">Default view</SelectItem>
                                <SelectItem value="saved" className="text-xs">Saved Searches</SelectItem>
                            </SelectContent>
                        </Select>

                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs border-none shadow-none font-bold text-muted-foreground flex items-center gap-1.5"
                            onClick={() => setShowFilters(!showFilters)}
                        >
                            {showFilters ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {showFilters ? "Hide Filters" : "Show Filters"} {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                        </Button>

                        <div className="relative w-[220px]">
                            <Search className="absolute left-2.5 top-[5px] h-3.5 w-3.5 text-muted-foreground/60" />
                            <Input
                                placeholder="Search companies..."
                                className="pl-8 h-6 text-xs rounded-xs bg-background border-primary/40 focus-visible:ring-primary w-full"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold text-primary hover:bg-primary/5 flex items-center gap-1">
                            <Sparkle className="h-3.5 w-3.5 text-amber-500" /> Research with AI
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-muted-foreground flex items-center gap-1">
                            <Workflow className="h-3.5 w-3.5" /> Create workflow
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-muted-foreground" onClick={triggerSearch}>
                            Save as new search
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-muted-foreground flex items-center gap-1">
                            <ArrowUpDown className="h-3.5 w-3.5" /> Sort
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-muted-foreground">
                            <Settings className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex flex-1 overflow-hidden">
                    {/* Left Sidebar: 9 Categories Accordion Filters */}
                    {showFilters && (
                        <div className="w-[300px] border-r bg-card/40 flex flex-col justify-between shrink-0 h-full overflow-hidden">
                            <div className="flex-1 overflow-y-auto">
                                {/* Quick Tabs Grid */}
                                <div className="px-6 border-b bg-card/10 flex items-center shrink-0">
                                    <div className="flex gap-4">
                                        <button
                                            className={`flex flex-col items-center justify-center px-4 py-2 border-b-2 transition-all ${activeTab === "total"
                                                ? "border-primary text-primary"
                                                : "border-transparent text-muted-foreground hover:text-foreground"
                                                }`}
                                            onClick={() => setActiveTab("total")}
                                        >
                                            <span className="text-xs font-bold">Total</span>
                                            <span className="mt-1 bg-muted border font-bold px-2 py-0.5 rounded text-[10px] text-foreground">
                                                7.9M
                                            </span>
                                        </button>

                                        <button
                                            className={`flex flex-col items-center justify-center px-4 py-2 border-b-2 transition-all ${activeTab === "net_new"
                                                ? "border-primary text-primary"
                                                : "border-transparent text-muted-foreground hover:text-foreground"
                                                }`}
                                            onClick={() => setActiveTab("net_new")}
                                        >
                                            <span className="text-xs font-bold">Net New</span>
                                            <span className="mt-1 bg-muted border font-bold px-2 py-0.5 rounded text-[10px] text-foreground">
                                                7.9M
                                            </span>
                                        </button>

                                        <button
                                            className={`flex flex-col items-center justify-center px-4 py-2 border-b-2 transition-all ${activeTab === "saved"
                                                ? "border-primary text-primary"
                                                : "border-transparent text-muted-foreground hover:text-foreground"
                                                }`}
                                            onClick={() => setActiveTab("saved")}
                                        >
                                            <span className="text-xs font-bold">Saved</span>
                                            <span className="mt-1 bg-muted border font-bold px-2 py-0.5 rounded text-[10px] text-foreground">
                                                0
                                            </span>
                                        </button>
                                    </div>
                                </div>
                                <Accordion type="multiple" defaultValue={["identity", "location"]} className="w-full">
                                    {/* 1. Company Identity */}
                                    <AccordionItem value="identity" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Company Identity</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">3-5 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Canonical Name</Label>
                                                <Input placeholder="e.g. google" className="h-8 text-xs bg-background" value={canonicalName} onChange={(e) => setCanonicalName(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Display Name</Label>
                                                <Input placeholder="e.g. Google LLC" className="h-8 text-xs bg-background" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Alternative Names</Label>
                                                <form onSubmit={(e) => {
                                                    e.preventDefault()
                                                    if (altNameInput.trim() && !alternativeNames.includes(altNameInput.trim())) {
                                                        setAlternativeNames(p => [...p, altNameInput.trim()])
                                                        setAltNameInput("")
                                                    }
                                                }} className="flex gap-1">
                                                    <Input placeholder="Add names..." className="h-8 text-xs bg-background" value={altNameInput} onChange={(e) => setAltNameInput(e.target.value)} />
                                                    <Button type="submit" size="sm" variant="secondary" className="h-8 shrink-0">Add</Button>
                                                </form>
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {alternativeNames.map(name => (
                                                        <Badge key={name} variant="outline" className="text-[9px] px-1.5 py-0.5 flex items-center gap-1">
                                                            {name}
                                                            <button type="button" onClick={() => setAlternativeNames(p => p.filter(n => n !== name))}>✕</button>
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Company Type</Label>
                                                <Select value={companyType} onValueChange={setCompanyType}>
                                                    <SelectTrigger className="w-full text-xs h-8">
                                                        <SelectValue placeholder="Select type" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="private" className="text-xs">Private</SelectItem>
                                                        <SelectItem value="public" className="text-xs">Public</SelectItem>
                                                        <SelectItem value="nonprofit" className="text-xs">Nonprofit</SelectItem>
                                                        <SelectItem value="partnership" className="text-xs">Partnership</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 2. Location */}
                                    <AccordionItem value="location" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Location</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">6-8 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Full Location String</Label>
                                                <Input placeholder="e.g. Austin, Texas" className="h-8 text-xs bg-background" value={fullLocation} onChange={(e) => setFullLocation(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Locality (City)</Label>
                                                <Input placeholder="e.g. Austin" className="h-8 text-xs bg-background" value={locality} onChange={(e) => setLocality(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Region (State/Province)</Label>
                                                <Input placeholder="e.g. Texas" className="h-8 text-xs bg-background" value={region} onChange={(e) => setRegion(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Country</Label>
                                                <Input placeholder="e.g. United States" className="h-8 text-xs bg-background" value={country} onChange={(e) => setCountry(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Continent</Label>
                                                <Input placeholder="e.g. North America" className="h-8 text-xs bg-background" value={continent} onChange={(e) => setContinent(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Postal Code</Label>
                                                <Input placeholder="e.g. 78701" className="h-8 text-xs bg-background" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 3. Industry */}
                                    <AccordionItem value="industry" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Industry</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">2-4 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Industry (v1)</Label>
                                                <Input placeholder="e.g. computer software" className="h-8 text-xs bg-background" value={industry} onChange={(e) => setIndustry(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Industry V2</Label>
                                                <Input placeholder="e.g. software development" className="h-8 text-xs bg-background" value={industryV2} onChange={(e) => setIndustryV2(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">NAICS Code</Label>
                                                <Input placeholder="e.g. 511210" className="h-8 text-xs bg-background" value={naicsCode} onChange={(e) => setNaicsCode(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">SIC Code</Label>
                                                <Input placeholder="e.g. 7372" className="h-8 text-xs bg-background" value={sicCode} onChange={(e) => setSicCode(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 4. Company Size */}
                                    <AccordionItem value="size" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Company Size</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">2-4 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Size Ranges</Label>
                                                <div className="grid grid-cols-2 gap-1.5">
                                                    {["1-10", "11-50", "51-200", "201-500", "500+", "10,000+"].map(size => (
                                                        <button
                                                            key={size}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedSizes(p => p.includes(size) ? p.filter(s => s !== size) : [...p, size])
                                                            }}
                                                            className={`px-2 py-1 text-[10px] border rounded transition-all text-center font-semibold ${selectedSizes.includes(size)
                                                                ? "border-primary bg-primary/10 text-primary"
                                                                : "border-border bg-background hover:bg-muted text-muted-foreground"
                                                                }`}
                                                        >
                                                            {size}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Min Employees</Label>
                                                <Input type="number" placeholder="e.g. 50" className="h-8 text-xs bg-background" value={minEmployees} onChange={(e) => setMinEmployees(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground flex items-center gap-1 text-amber-500">
                                                    12-Mo Growth Rate <Lock className="h-2.5 w-2.5" />
                                                </Label>
                                                <Input placeholder="e.g. >10%" className="h-8 text-xs bg-background" value={growthRate12m} onChange={(e) => setGrowthRate12m(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 5. Business Info */}
                                    <AccordionItem value="business" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Business Info</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">5-8 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Website Domain</Label>
                                                <Input placeholder="e.g. stripe.com" className="h-8 text-xs bg-background" value={websiteDomain} onChange={(e) => setWebsiteDomain(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Founded Year</Label>
                                                <Input placeholder="e.g. 2010" className="h-8 text-xs bg-background" value={foundedYear} onChange={(e) => setFoundedYear(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground flex items-center gap-1 text-amber-500">
                                                    Inferred Revenue <Lock className="h-2.5 w-2.5" />
                                                </Label>
                                                <Input placeholder="e.g. $10M-$50M" className="h-8 text-xs bg-background" value={inferredRevenue} onChange={(e) => setInferredRevenue(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Stock Ticker</Label>
                                                <Input placeholder="e.g. MSFT" className="h-8 text-xs bg-background" value={stockTicker} onChange={(e) => setStockTicker(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Stock Exchange (MIC)</Label>
                                                <Input placeholder="e.g. XNAS" className="h-8 text-xs bg-background" value={micExchange} onChange={(e) => setMicExchange(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Ultimate Parent</Label>
                                                <Input placeholder="Parent company..." className="h-8 text-xs bg-background" value={ultimateParent} onChange={(e) => setUltimateParent(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 6. Social Presence */}
                                    <AccordionItem value="social" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Social Presence</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">5-8 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">LinkedIn URL</Label>
                                                <Input placeholder="linkedin.com/company/..." className="h-8 text-xs bg-background" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">LinkedIn Slug</Label>
                                                <Input placeholder="e.g. google" className="h-8 text-xs bg-background" value={linkedinSlug} onChange={(e) => setLinkedinSlug(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">LinkedIn ID</Label>
                                                <Input placeholder="e.g. 1441" className="h-8 text-xs bg-background" value={linkedinId} onChange={(e) => setLinkedinId(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Twitter URL</Label>
                                                <Input placeholder="twitter.com/..." className="h-8 text-xs bg-background" value={twitterUrl} onChange={(e) => setTwitterUrl(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Facebook URL</Label>
                                                <Input placeholder="facebook.com/..." className="h-8 text-xs bg-background" value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 7. Funding */}
                                    <AccordionItem value="funding" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <div className="flex items-center gap-2">
                                                <span>Funding</span>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <span className="flex items-center justify-center bg-primary/10 text-primary rounded-full px-1.5 py-0.5 text-[9px] font-bold">
                                                            <Database className="h-2.5 w-2.5 mr-0.5" /> 1
                                                        </span>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right" className="flex items-center gap-1.5 border border-primary/20 bg-background text-foreground shadow-lg">
                                                        <Database className="h-3.5 w-3.5 text-primary" />
                                                        <p>Funding filters cost <strong>1 credit</strong> per search.</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </div>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">4-6 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Total Funding Raised</Label>
                                                <Input placeholder="e.g. >$10M" className="h-8 text-xs bg-background" value={totalFunding} onChange={(e) => setTotalFunding(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Latest Funding Stage</Label>
                                                <Input placeholder="e.g. Series B" className="h-8 text-xs bg-background" value={fundingStage} onChange={(e) => setFundingStage(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Last Funding Date</Label>
                                                <Input type="date" className="h-8 text-xs bg-background" value={lastFundingDate} onChange={(e) => setLastFundingDate(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Number of Funding Rounds</Label>
                                                <Input type="number" placeholder="e.g. 3" className="h-8 text-xs bg-background" value={fundingRounds} onChange={(e) => setFundingRounds(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 8. Technologies/Tags */}
                                    <AccordionItem value="technologies" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Technologies/Tags</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">5-10 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Industry Tags</Label>
                                                <form onSubmit={(e) => {
                                                    e.preventDefault()
                                                    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
                                                        setTags(p => [...p, tagInput.trim()])
                                                        setTagInput("")
                                                    }
                                                }} className="flex gap-1">
                                                    <Input placeholder="Add tag..." className="h-8 text-xs bg-background" value={tagInput} onChange={(e) => setTagInput(e.target.value)} />
                                                    <Button type="submit" size="sm" variant="secondary" className="h-8 shrink-0">Add</Button>
                                                </form>
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {tags.map(t => (
                                                        <Badge key={t} variant="outline" className="text-[9px] px-1.5 py-0.5 flex items-center gap-1">
                                                            {t}
                                                            <button type="button" onClick={() => setTags(p => p.filter(x => x !== t))}>✕</button>
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Alternative Domains</Label>
                                                <form onSubmit={(e) => {
                                                    e.preventDefault()
                                                    if (altDomainInput.trim() && !altDomains.includes(altDomainInput.trim())) {
                                                        setAltDomains(p => [...p, altDomainInput.trim()])
                                                        setAltDomainInput("")
                                                    }
                                                }} className="flex gap-1">
                                                    <Input placeholder="Add domain..." className="h-8 text-xs bg-background" value={altDomainInput} onChange={(e) => setAltDomainInput(e.target.value)} />
                                                    <Button type="submit" size="sm" variant="secondary" className="h-8 shrink-0">Add</Button>
                                                </form>
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {altDomains.map(d => (
                                                        <Badge key={d} variant="outline" className="text-[9px] px-1.5 py-0.5 flex items-center gap-1">
                                                            {d}
                                                            <button type="button" onClick={() => setAltDomains(p => p.filter(x => x !== d))}>✕</button>
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Tech Stack Keywords</Label>
                                                <Input placeholder="e.g. React, Docker" className="h-8 text-xs bg-background" value={techKeywords} onChange={(e) => setTechKeywords(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 9. Miscellaneous */}
                                    <AccordionItem value="misc" className="border-b px-4 py-0.5">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                            <span>Miscellaneous</span>
                                            <Badge variant="outline" className="text-[9px] font-normal text-muted-foreground">5-10 fields</Badge>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Dataset Version</Label>
                                                <Input placeholder="e.g. 34.2" className="h-8 text-xs bg-background" value={datasetVersion} onChange={(e) => setDatasetVersion(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground flex items-center gap-1 text-amber-500">
                                                    Affiliated Entities <Lock className="h-2.5 w-2.5" />
                                                </Label>
                                                <Input placeholder="Search parent/child..." className="h-8 text-xs bg-background" value={affiliatedEntities} onChange={(e) => setAffiliatedEntities(e.target.value)} />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground flex items-center gap-1 text-amber-500">
                                                    All Subsidiaries <Lock className="h-2.5 w-2.5" />
                                                </Label>
                                                <Input placeholder="Search subsidiaries..." className="h-8 text-xs bg-background" value={subsidiaries} onChange={(e) => setSubsidiaries(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            </div>

                            {/* Bottom Panel Actions */}
                            <div className="px-4 border-t bg-card/60 flex items-center justify-between gap-3 shrink-0">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-xs text-muted-foreground h-6 my-2 font-semibold flex-1"
                                    onClick={handleClearFilters}
                                >
                                    Clear filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-xs h-6 font-semibold border-border/80 text-foreground flex-1 flex items-center justify-center gap-1.5"
                                    onClick={triggerSearch}
                                >
                                    Apply
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Right Content Table Area */}
                    <div className="flex-1 flex flex-col h-full overflow-hidden">


                        {/* Companies Grid Table */}
                        <div className="flex-1 overflow-auto bg-background/50">
                            {isSearching ? (
                                <div className="h-full flex flex-col items-center justify-center p-8">
                                    <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-4" />
                                    <p className="text-muted-foreground font-medium">Loading matching companies from PDL...</p>
                                </div>
                            ) : companies.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center p-8 bg-white dark:bg-card min-h-[500px]">
                                    <Search className="h-24 w-24 text-foreground mb-6 stroke-[1]" />
                                    <p className="text-[15px] font-medium text-foreground mb-8 text-center max-w-sm">
                                        Try adjusting your search or filters to find what you're looking for.
                                    </p>
                                    <div className="flex items-center gap-3">
                                        <Button variant="outline" className="h-10 px-6 font-semibold text-foreground bg-white hover:bg-slate-500 shadow-sm rounded-md" onClick={handleClearFilters}>
                                            Reset filters
                                        </Button>
                                        <Button className="h-10 px-6 bg-[#2D2D2D] hover:bg-[#2D2D2D]/90 text-white font-semibold border-0 shadow-none rounded-md">
                                            <Sparkles className="h-4 w-4 mr-2 text-amber-300 fill-amber-300" />
                                            Search with AI
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="relative h-full">
                                    <div
                                        className="border border-border/80 overflow-x-auto bg-card"
                                        onScroll={(e) => {
                                            const target = e.currentTarget;
                                            setIsScrolled(target.scrollLeft > 0);
                                        }}
                                    >
                                        <table className="min-w-[3200px] text-left border-collapse table-fixed">
                                            <thead>
                                                <tr className="bg-muted/20 border-b text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                                    <th className="py-2.5 px-4 w-12 text-center sticky left-0 bg-background dark:bg-card z-20">
                                                        <Checkbox
                                                            className="border border-slate-300"
                                                            checked={selectedCompanyIds.length === companies.length}
                                                            onCheckedChange={() => {
                                                                if (selectedCompanyIds.length === companies.length) {
                                                                    setSelectedCompanyIds([])
                                                                } else {
                                                                    setSelectedCompanyIds(companies.map(c => c.id))
                                                                }
                                                            }}
                                                        />
                                                    </th>
                                                    <th
                                                        className="py-2.5 px-4 w-64 sticky left-12 bg-background dark:bg-card z-40 border-r border-border/80"
                                                    >
                                                        Company Name
                                                    </th>
                                                    <th className="py-2.5 px-4 w-80">{"Headline / Summary"}</th>
                                                    <th className="py-2.5 px-4 w-44">Industry</th>
                                                    <th className="py-2.5 px-4 w-44">Industry V2</th>
                                                    <th className="py-2.5 px-4 w-48">Location</th>
                                                    <th className="py-2.5 px-4 w-32 text-right">Employees</th>
                                                    <th className="py-2.5 px-4 w-32 text-center">Growth (12m)</th>
                                                    <th className="py-2.5 px-4 w-28 text-center">Size Range</th>
                                                    <th className="py-2.5 px-4 w-24 text-center">Founded</th>
                                                    <th className="py-2.5 px-4 w-32 text-right">Total Funding</th>
                                                    <th className="py-2.5 px-4 w-32 text-center">Funding Stage</th>
                                                    <th className="py-2.5 px-4 w-36 text-center">Last Funding</th>
                                                    <th className="py-2.5 px-4 w-28 text-center">Ticker</th>
                                                    <th className="py-2.5 px-4 w-32 text-center">Exchange</th>
                                                    <th className="py-2.5 px-4 w-36 text-right">Revenue (Est.)</th>
                                                    <th className="py-2.5 px-4 w-60">NAICS Codes</th>
                                                    <th className="py-2.5 px-4 w-60">SIC Codes</th>
                                                    <th className="py-2.5 px-4 w-80">Alternative Names</th>
                                                    <th className="py-2.5 px-4 w-80">{"Tags / Tech Stack"}</th>
                                                    <th className="py-2.5 px-4 w-40">Links</th>
                                                    {/* <th className="py-2.5 px-4 w-32 text-center">Status</th> */}
                                                    <th className="py-2.5 px-4 w-28 text-center">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y text-xs">
                                                {companies.map(company => (
                                                    <tr
                                                        key={company.id}
                                                        className={selectedCompanyIds.includes(company.id) ? "hover:bg-muted/30 transition-colors bg-primary/5 group" : "hover:bg-muted/30 transition-colors group"}
                                                    >
                                                        {/* Checkbox */}
                                                        <td className="py-3 px-4 text-center sticky left-0 bg-background dark:bg-card group-hover:bg-muted z-10">
                                                            <Checkbox
                                                                className="border border-slate-300"
                                                                checked={selectedCompanyIds.includes(company.id)}
                                                                onCheckedChange={() => {
                                                                    setSelectedCompanyIds(prev =>
                                                                        prev.includes(company.id) ? prev.filter(id => id !== company.id) : [...prev, company.id]
                                                                    )
                                                                }}
                                                            />
                                                        </td>

                                                        {/* Name and logo */}
                                                        <td
                                                            className="py-3 px-4 sticky left-12 bg-background dark:bg-card group-hover:bg-muted z-20 border-r border-border/80 cursor-pointer"
                                                            onClick={() => setSelectedDrawerCompany(company)}
                                                        >
                                                            <div className="flex items-center gap-3 max-w-50">
                                                                <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border bg-primary/30 text-primary`}>
                                                                    {company.logo_letter}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="font-bold text-foreground text-sm flex items-center gap-1.5 overflow-hidden">
                                                                        <span className="truncate hover:underline hover:text-primary transition-colors block" title={company.display_name}>{company.display_name}</span>
                                                                        {company.type && (
                                                                            <Badge variant="outline" className="text-[9px] px-1 py-0 rounded-xs bg-muted/30 text-muted-foreground lowercase shrink-0">
                                                                                {company.type}
                                                                            </Badge>
                                                                        )}
                                                                    </div>
                                                                    <span className="text-[10px] text-muted-foreground font-medium block truncate" title={company.website || "No domain"}>
                                                                        {company.website || "No domain"}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Headline & Summary */}
                                                        <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                            <div className="text-foreground font-medium text-[11px] line-clamp-1" title={company.headline}>
                                                                {company.headline || "N/A"}
                                                            </div>
                                                            <div className="text-muted-foreground text-[10px] line-clamp-1" title={company.summary}>
                                                                {company.summary || ""}
                                                            </div>
                                                        </td>

                                                        {/* Industry */}
                                                        <td className="py-3 px-4 overflow-hidden truncate font-medium text-foreground border-b border-border/80">
                                                            {company.industry || "N/A"}
                                                        </td>

                                                        {/* Industry V2 */}
                                                        <td className="py-3 px-4 overflow-hidden truncate text-muted-foreground border-b border-border/80">
                                                            {company.industry_v2 || "N/A"}
                                                        </td>

                                                        {/* Location */}
                                                        <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                            <div className="font-semibold text-foreground truncate">
                                                                {[company.location?.locality, company.location?.region].filter(Boolean).join(", ") || "N/A"}
                                                            </div>
                                                            <div className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                                                                <span>{company.location?.country || ""}</span>
                                                                {company.location?.continent && (
                                                                    <span className="text-[9px] opacity-75">({company.location?.continent})</span>
                                                                )}
                                                            </div>
                                                            {company.location?.street_address && (
                                                                <div className="text-[9px] text-muted-foreground/80 truncate">
                                                                    {company.location.street_address} {company.location.postal_code || ""}
                                                                </div>
                                                            )}
                                                        </td>

                                                        {/* Employee Count */}
                                                        <td className="py-3 px-4 text-right font-semibold text-foreground border-b border-border/80">
                                                            {company.employee_count ? company.employee_count.toLocaleString() : "0"}
                                                        </td>

                                                        {/* Employee Growth Rate */}
                                                        <td className="py-3 px-4 text-center">
                                                            <Badge variant="outline" className={company.growth_rate_12m && !company.growth_rate_12m.startsWith('-') && company.growth_rate_12m !== '0%'
                                                                ? "font-bold border-none px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                                                : "font-bold border-none px-2 py-0.5 rounded bg-muted/30 text-muted-foreground"
                                                            }>
                                                                {company.growth_rate_12m || "0%"}
                                                            </Badge>
                                                        </td>

                                                        {/* Size */}
                                                        <td className="py-3 px-4 text-center">
                                                            <Badge variant="outline" className="font-semibold border-border/60 text-muted-foreground px-2 py-0.5 rounded bg-muted/10">
                                                                {company.size || "1-10"}
                                                            </Badge>
                                                        </td>

                                                        {/* Founded */}
                                                        <td className="py-3 px-4 text-center text-muted-foreground font-medium">
                                                            {company.founded || "N/A"}
                                                        </td>

                                                        {/* Total Funding */}
                                                        <td className="py-3 px-4 text-right font-bold text-amber-600 dark:text-amber-400">
                                                            {formatFunding(company.total_funding_raised)}
                                                        </td>

                                                        {/* Latest Funding Stage */}
                                                        <td className="py-3 px-4 text-center">
                                                            {company.latest_funding_stage ? (
                                                                <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-none font-semibold px-2 py-0.5 rounded uppercase text-[10px]">
                                                                    {company.latest_funding_stage}
                                                                </Badge>
                                                            ) : (
                                                                <span className="text-muted-foreground">N/A</span>
                                                            )}
                                                        </td>

                                                        {/* Last Funding Date */}
                                                        <td className="py-3 px-4 text-center text-muted-foreground font-medium">
                                                            {company.last_funding_date || "N/A"}
                                                        </td>

                                                        {/* Ticker */}
                                                        <td className="py-3 px-4 text-center">
                                                            {company.ticker ? (
                                                                <Badge variant="outline" className="border-primary/30 text-primary font-bold px-1.5 py-0.5 rounded-xs uppercase">
                                                                    {company.ticker}
                                                                </Badge>
                                                            ) : (
                                                                <span className="text-muted-foreground/50">-</span>
                                                            )}
                                                        </td>

                                                        {/* MIC Exchange */}
                                                        <td className="py-3 px-4 text-center text-muted-foreground">
                                                            {company.mic_exchange || "N/A"}
                                                        </td>

                                                        {/* Inferred Revenue */}
                                                        <td className="py-3 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                                                            {company.inferred_revenue || "N/A"}
                                                        </td>

                                                        {/* NAICS */}
                                                        <td className="py-3 px-4 overflow-hidden truncate text-muted-foreground text-[11px]" title={formatNAICS(company.naics || [])}>
                                                            {formatNAICS(company.naics || [])}
                                                        </td>

                                                        {/* SIC */}
                                                        <td className="py-3 px-4 overflow-hidden truncate text-muted-foreground text-[11px]" title={formatSIC(company.sic || [])}>
                                                            {formatSIC(company.sic || [])}
                                                        </td>

                                                        {/* Alternative Names */}
                                                        <td className="py-3 px-4 overflow-hidden truncate text-muted-foreground" title={formatAltNames(company.alternative_names || [])}>
                                                            {formatAltNames(company.alternative_names || [])}
                                                        </td>

                                                        {/* Tags */}
                                                        <td className="py-3 px-4 overflow-hidden">
                                                            <div className="flex flex-wrap gap-1 max-h-12 overflow-y-auto">
                                                                {company.tags && company.tags.length > 0 ? (
                                                                    company.tags.map((t, idx) => (
                                                                        <Badge key={idx} variant="outline" className="text-[9px] px-1 py-0 rounded-xs bg-muted/40 text-muted-foreground border-muted-foreground/20 font-medium">
                                                                            {t}
                                                                        </Badge>
                                                                    ))
                                                                ) : (
                                                                    <span className="text-muted-foreground">N/A</span>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* Links */}
                                                        <td className="py-3 px-4">
                                                            <div className="flex items-center gap-1.5 text-muted-foreground/80">
                                                                {company.website && (
                                                                    <a href={`https://${company.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-primary p-1 bg-muted/40 rounded transition-all">
                                                                        <LinkIcon className="h-3.5 w-3.5" />
                                                                    </a>
                                                                )}
                                                                {company.linkedin_url && (
                                                                    <a href={`https://${company.linkedin_url}`} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 p-1 bg-muted/40 rounded transition-all">
                                                                        <Briefcase className="h-3.5 w-3.5" />
                                                                    </a>
                                                                )}
                                                                {company.facebook_url && (
                                                                    <a href={`https://${company.facebook_url}`} target="_blank" rel="noopener noreferrer" className="hover:text-blue-800 p-1 bg-muted/40 rounded transition-all">
                                                                        <Facebook className="h-3.5 w-3.5" />
                                                                    </a>
                                                                )}
                                                                {company.twitter_url && (
                                                                    <a href={`https://${company.twitter_url}`} target="_blank" rel="noopener noreferrer" className="hover:text-neutral-900 dark:hover:text-white p-1 bg-muted/40 rounded transition-all">
                                                                        <Twitter className="h-3.5 w-3.5" />
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* Status */}
                                                        {/* <td className="py-3 px-4 text-center text-muted-foreground font-semibold">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                                        Ready
                                                    </div>
                                                </td> */}

                                                        {/* Action (Save) */}
                                                        <td className="py-3 px-4 text-center">
                                                            <div className="flex items-center gap-2 justify-center">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="h-7 w-7 p-0"
                                                                    onClick={() => setSelectedDrawerCompany(company)}
                                                                    title="View Details"
                                                                >
                                                                    <Eye className="h-4 w-4 text-muted-foreground hover:text-primary" />
                                                                </Button>
                                                                {company.isSaved ? (
                                                                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none font-semibold px-2 py-0.5 rounded flex items-center gap-1 justify-center min-w-[70px]">
                                                                        <Check className="h-3 w-3" /> Saved
                                                                    </Badge>
                                                                ) : (
                                                                    <Button
                                                                        variant="outline"
                                                                        size="sm"
                                                                        className="h-7 text-[11px] font-bold border-border/80 text-foreground hover:bg-primary hover:text-primary-foreground flex items-center gap-1 justify-center min-w-[70px]"
                                                                        onClick={() => handleSaveSingle(company.id)}
                                                                    >
                                                                        <PlusCircle className="h-3 w-3" /> Save
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>


                        {/* Pagination Panel */}
                        <div className="flex items-center justify-between border-t border-border bg-card px-6 text-xs font-semibold text-muted-foreground shrink-0">
                            <div className="flex items-center gap-1.5">
                                <span>Show</span>
                                <Select value={pageSize.toString()} onValueChange={(val) => setPageSize(Number(val))}>
                                    <SelectTrigger className="h-7 text-xs">
                                        <SelectValue placeholder={pageSize.toString()} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10" className="text-xs">10</SelectItem>
                                        <SelectItem value="30" className="text-xs">30</SelectItem>
                                        <SelectItem value="50" className="text-xs">50</SelectItem>
                                        <SelectItem value="100" className="text-xs">100</SelectItem>
                                    </SelectContent>
                                </Select>
                                <span>of 7.922M companies</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" className="h-7 text-xs border-border/80 text-muted-foreground disabled:opacity-40" disabled>
                                    Prev
                                </Button>
                                <span className="font-bold text-foreground">1</span>
                                <Button variant="outline" size="sm" className="h-7 text-xs border-border/80 text-muted-foreground">
                                    Next
                                </Button>
                            </div>
                        </div>
                    </div>
                    <Sheet open={!!selectedDrawerCompany} onOpenChange={(open) => !open && setSelectedDrawerCompany(null)}>
                        <SheetContent side="right" className="w-full sm:max-w-[70vw] sm:w-[70vw] p-0 flex flex-col bg-slate-50 dark:bg-background border-l-0 shadow-2xl">
                            {selectedDrawerCompany && (
                                <>
                                    {/* Top Header - Apollo style */}
                                    <div className="bg-white dark:bg-card border-b px-6 py-5 flex items-center justify-between sticky top-0 z-10 shadow-sm">
                                        <div className="flex items-center gap-4">
                                            <div className={`h-14 w-14 rounded-lg flex items-center justify-center font-bold text-2xl shrink-0 shadow-sm border bg-primary/20 text-primary`}>
                                                {selectedDrawerCompany.logo_letter}
                                            </div>
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-2">
                                                    <h2 className="text-xl font-bold text-foreground">{selectedDrawerCompany.display_name}</h2>
                                                    {selectedDrawerCompany.type && (
                                                        <Badge variant="secondary" className="text-[10px] uppercase font-semibold">{selectedDrawerCompany.type}</Badge>
                                                    )}
                                                </div>
                                                <div className="text-[13px] text-muted-foreground flex items-center gap-2 mt-1 font-medium">
                                                    <span>{selectedDrawerCompany.industry || "No industry"}</span>
                                                    {selectedDrawerCompany.location?.locality && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{selectedDrawerCompany.location.locality}, {selectedDrawerCompany.location.country}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        {/* <div className="flex items-center gap-3">
                                        <Button variant="outline" size="sm" className="h-8 font-semibold bg-white dark:bg-card text-foreground border-border shadow-sm hover:bg-muted">
                                            <Plus className="h-3.5 w-3.5 mr-1" /> Add to list
                                        </Button>
                                        <Button size="sm" className="h-8 bg-yellow-400 hover:bg-yellow-500 text-black border border-yellow-500 font-semibold shadow-sm">
                                            <Check className="h-3.5 w-3.5 mr-1" /> Save company
                                        </Button>
                                    </div> */}
                                    </div>

                                    {/* Main Body */}
                                    <div className="flex-1 px-2 py-0 flex gap-2 flex-col lg:flex-row overflow-y-auto">

                                        {/* Left Sidebar - Company Details */}
                                        <div className="w-full lg:w-[350px] shrink-0 space-y-4">
                                            <Card className="rounded-md shadow-sm border-border/60 bg-white dark:bg-card">
                                                <CardHeader className="p-4 pb-3 border-b border-border/40">
                                                    <CardTitle className="text-sm font-semibold flex justify-between items-center text-foreground">
                                                        Company details
                                                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="p-0">
                                                    <div className="divide-y divide-border/40 text-[13px]">
                                                        {/* Industries */}
                                                        <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-start">
                                                            <div className="text-muted-foreground font-medium pt-1">Industries</div>
                                                            <div className="flex flex-wrap gap-1.5">
                                                                {selectedDrawerCompany.industry && (
                                                                    <Badge variant="secondary" className="font-normal bg-muted/60 text-foreground border-none px-2.5 py-0.5 rounded-full">{selectedDrawerCompany.industry}</Badge>
                                                                )}
                                                                {selectedDrawerCompany.industry_v2 && selectedDrawerCompany.industry_v2 !== selectedDrawerCompany.industry && (
                                                                    <Badge variant="secondary" className="font-normal bg-muted/60 text-foreground border-none px-2.5 py-0.5 rounded-full">{selectedDrawerCompany.industry_v2}</Badge>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Keywords / Tags */}
                                                        {selectedDrawerCompany.tags && selectedDrawerCompany.tags.length > 0 && (
                                                            <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-start">
                                                                <div className="text-muted-foreground font-medium pt-1">Keywords</div>
                                                                <div className="flex flex-wrap gap-1.5 min-w-0">
                                                                    {selectedDrawerCompany.tags.slice(0, 8).map((tag, i) => (
                                                                        <Badge key={i} variant="secondary" className="font-normal bg-muted/60 text-foreground border-none px-2.5 py-0.5 rounded-full truncate max-w-full block" title={tag}>{tag}</Badge>
                                                                    ))}
                                                                    {selectedDrawerCompany.tags.length > 8 && (
                                                                        <span className="text-xs text-muted-foreground font-medium mt-1 cursor-pointer hover:underline flex items-center shrink-0">
                                                                            Show all {selectedDrawerCompany.tags.length} <ChevronDown className="h-3 w-3 ml-0.5" />
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Founding Year */}
                                                        <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-center">
                                                            <div className="text-muted-foreground font-medium">Founding year</div>
                                                            <div className="text-foreground font-medium">{selectedDrawerCompany.founded || "N/A"}</div>
                                                        </div>

                                                        {/* Employees */}
                                                        <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-center">
                                                            <div className="text-muted-foreground font-medium leading-tight">Number of<br />employees</div>
                                                            <div className="text-foreground font-medium">
                                                                {selectedDrawerCompany.employee_count
                                                                    ? `${selectedDrawerCompany.employee_count.toLocaleString()} employees`
                                                                    : selectedDrawerCompany.size || "N/A"}
                                                            </div>
                                                        </div>

                                                        {/* SIC Codes */}
                                                        {selectedDrawerCompany.sic && selectedDrawerCompany.sic.length > 0 && (
                                                            <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-center">
                                                                <div className="text-muted-foreground font-medium">SIC codes</div>
                                                                <div className="flex flex-wrap gap-2 text-foreground font-medium bg-muted/30 px-2.5 py-1 rounded w-fit border border-border/40">
                                                                    {selectedDrawerCompany.sic.map(s => s.sic_code).filter(Boolean).slice(0, 4).join("   ")}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* NAICS Codes */}
                                                        {selectedDrawerCompany.naics && selectedDrawerCompany.naics.length > 0 && (
                                                            <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-center">
                                                                <div className="text-muted-foreground font-medium">NAICS codes</div>
                                                                <div className="flex flex-wrap gap-2 text-foreground font-medium bg-muted/30 px-2.5 py-1 rounded w-fit border border-border/40">
                                                                    {selectedDrawerCompany.naics.map(n => n.naics_code).filter(Boolean).slice(0, 4).join("   ")}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Ticker */}
                                                        {selectedDrawerCompany.ticker && (
                                                            <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-center">
                                                                <div className="text-muted-foreground font-medium">Ticker</div>
                                                                <div className="text-foreground font-medium flex items-center gap-2">
                                                                    <Badge variant="outline" className="bg-muted/50">{selectedDrawerCompany.ticker}</Badge>
                                                                    {selectedDrawerCompany.mic_exchange && (
                                                                        <span className="text-xs text-muted-foreground">({selectedDrawerCompany.mic_exchange})</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Alternative Names */}
                                                        {selectedDrawerCompany.alternative_names && selectedDrawerCompany.alternative_names.length > 0 && (
                                                            <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-start">
                                                                <div className="text-muted-foreground font-medium pt-1">Alt names</div>
                                                                <div className="flex flex-wrap gap-1.5 min-w-0">
                                                                    {selectedDrawerCompany.alternative_names.slice(0, 3).map((name, i) => (
                                                                        <span key={i} className="text-[11px] text-foreground bg-muted/60 px-2 py-0.5 rounded-sm capitalize truncate max-w-full block" title={name}>{name}</span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Alternative Domains */}
                                                        {selectedDrawerCompany.alternative_domains && selectedDrawerCompany.alternative_domains.length > 0 && (
                                                            <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-start">
                                                                <div className="text-muted-foreground font-medium pt-1">Alt domains</div>
                                                                <div className="flex flex-wrap gap-1.5 min-w-0">
                                                                    {selectedDrawerCompany.alternative_domains.slice(0, 3).map((domain, i) => (
                                                                        <span key={i} className="text-[11px] text-foreground bg-muted/60 px-2 py-0.5 rounded-sm lowercase truncate max-w-full block" title={domain}>{domain}</span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Links */}
                                                        <div className="grid grid-cols-[110px_1fr] p-4 gap-4 items-center">
                                                            <div className="text-muted-foreground font-medium">Links</div>
                                                            <div className="flex items-center gap-3">
                                                                {selectedDrawerCompany.website && (
                                                                    <a href={`https://${selectedDrawerCompany.website}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                                                                        <LinkIcon className="h-4 w-4" />
                                                                    </a>
                                                                )}
                                                                {selectedDrawerCompany.linkedin_url && (
                                                                    <a href={`https://${selectedDrawerCompany.linkedin_url}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-blue-600 transition-colors">
                                                                        <Briefcase className="h-4 w-4" />
                                                                    </a>
                                                                )}
                                                                {selectedDrawerCompany.twitter_url && (
                                                                    <a href={`https://${selectedDrawerCompany.twitter_url}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-sky-500 transition-colors">
                                                                        <Twitter className="h-4 w-4" />
                                                                    </a>
                                                                )}
                                                                {selectedDrawerCompany.facebook_url && (
                                                                    <a href={`https://${selectedDrawerCompany.facebook_url}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-blue-800 transition-colors">
                                                                        <Facebook className="h-4 w-4" />
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </div>

                                        {/* Right Pane - Insights */}
                                        <div className="flex-1 flex flex-col min-w-0">
                                            <Tabs defaultValue="overview" className="w-full">
                                                <div className="flex items-center justify-between pb-0 mb-2 px-2">
                                                    <TabsList className="bg-transparent h-10 p-0 space-x-1 border-none">
                                                        <TabsTrigger value="overview" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:bg-primary/20 rounded-md h-10 p-0 px-2 text-[14px] font-semibold text-muted-foreground data-[state=active]:text-foreground">
                                                            Overview
                                                        </TabsTrigger>
                                                        <TabsTrigger value="people" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:bg-primary/20 rounded-md h-10 p-0 px-2 text-[14px] font-semibold text-muted-foreground data-[state=active]:text-foreground">
                                                            People
                                                        </TabsTrigger>
                                                    </TabsList>
                                                </div>

                                                <TabsContent value="overview" className="m-0 space-y-6">
                                                    <div className="bg-white dark:bg-card p-6 rounded-md shadow-sm border border-border/60 mb-10">
                                                        <div className="flex items-center justify-between mb-5">
                                                            <h3 className="text-base font-bold text-foreground">Company insights</h3>
                                                            {/* <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted"><Settings className="h-4 w-4" /></Button> */}
                                                        </div>

                                                        <div className="space-y-6">
                                                            {/* Headline / Summary */}
                                                            <div className="grid grid-cols-[150px_1fr] gap-4 text-[13px] border-b border-border/40 pb-6">
                                                                <div className="text-muted-foreground font-medium pt-1">About</div>
                                                                <div>
                                                                    {selectedDrawerCompany.headline && (
                                                                        <div className="font-medium text-foreground mb-2 text-sm">
                                                                            {selectedDrawerCompany.headline}
                                                                        </div>
                                                                    )}
                                                                    <div className="text-muted-foreground leading-relaxed">
                                                                        {selectedDrawerCompany.summary || "No summary available for this company."}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="grid grid-cols-[150px_1fr] gap-4 text-[13px] items-center border-b border-border/40 pb-6">
                                                                <div className="text-muted-foreground font-medium">Estimated Revenue</div>
                                                                <div className="font-semibold text-foreground">
                                                                    {selectedDrawerCompany.inferred_revenue ? (
                                                                        <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400 px-2.5 py-1 rounded-md text-sm border border-emerald-200 dark:border-emerald-800/50">
                                                                            {selectedDrawerCompany.inferred_revenue}
                                                                        </span>
                                                                    ) : "No relevant data"}
                                                                </div>
                                                            </div>

                                                            <div className="grid grid-cols-[150px_1fr] gap-4 text-[13px] items-center border-b border-border/40 pb-6">
                                                                <div className="text-muted-foreground font-medium">Relevant technology</div>
                                                                <div className="font-medium text-muted-foreground">
                                                                    {selectedDrawerCompany.tags && selectedDrawerCompany.tags.length > 0 ? (
                                                                        <span className="text-foreground">{selectedDrawerCompany.tags.slice(0, 3).join(", ")}...</span>
                                                                    ) : "No relevant technologies"}
                                                                </div>
                                                            </div>

                                                            <div className="grid grid-cols-[150px_1fr] gap-4 text-[13px] items-start border-b border-border/40 pb-6">
                                                                <div className="text-muted-foreground font-medium">Funding</div>
                                                                <div className="text-foreground space-y-3">
                                                                    {selectedDrawerCompany.total_funding_raised ? (
                                                                        <div className="flex items-center gap-2">
                                                                            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400 border-none font-semibold uppercase text-[10px] px-2 py-0.5 rounded-sm">
                                                                                {selectedDrawerCompany.latest_funding_stage || "FUNDED"}
                                                                            </Badge>
                                                                            <span className="font-semibold">{formatFunding(selectedDrawerCompany.total_funding_raised)} raised</span>
                                                                            {selectedDrawerCompany.last_funding_date && <span className="text-muted-foreground ml-1">in {selectedDrawerCompany.last_funding_date}</span>}
                                                                        </div>
                                                                    ) : (
                                                                        <div className="text-muted-foreground">No relevant funding</div>
                                                                    )}

                                                                    {selectedDrawerCompany.number_funding_rounds && (
                                                                        <div className="text-xs font-medium">
                                                                            Total Rounds: <span className="font-semibold">{selectedDrawerCompany.number_funding_rounds}</span>
                                                                        </div>
                                                                    )}
                                                                    {selectedDrawerCompany.funding_stages && selectedDrawerCompany.funding_stages.length > 0 && (
                                                                        <div className="flex flex-wrap gap-1.5">
                                                                            {selectedDrawerCompany.funding_stages.map((stage, i) => (
                                                                                <span key={i} className="text-[10px] uppercase font-bold text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-sm border border-border/50">{stage}</span>
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="grid grid-cols-[150px_1fr] gap-4 text-[13px] items-start">
                                                                <div className="text-muted-foreground font-medium">Employees</div>
                                                                <div className="text-foreground space-y-2">
                                                                    {selectedDrawerCompany.employee_count_by_country && Object.keys(selectedDrawerCompany.employee_count_by_country).length > 0 ? (
                                                                        <div className="flex flex-wrap gap-4">
                                                                            {Object.entries(selectedDrawerCompany.employee_count_by_country).map(([country, count]) => (
                                                                                <div key={country} className="flex items-center gap-1.5">
                                                                                    <span className="text-xs font-semibold uppercase text-muted-foreground">{country}</span>
                                                                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 rounded-sm bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-none">{count}</Badge>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    ) : (
                                                                        <div className="text-muted-foreground">No regional employee data</div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </TabsContent>

                                                <TabsContent value="people" className="m-0 space-y-6">
                                                    <PeopleTabContent companyName={selectedDrawerCompany.display_name} />
                                                </TabsContent>
                                            </Tabs>
                                        </div>
                                    </div>
                                </>
                            )}
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
            </TooltipProvider>
        )
    }

    // Prospeo API Integration
    interface ProspeoResult {
        person: {
            person_id: string;
            full_name: string;
            first_name: string;
            last_name: string;
            current_job_title: string;
            headline: string;
            linkedin_url: string;
            location: {
                country: string;
                state: string | null;
                city: string | null;
            };
            email: {
                status: string;
                email: string | null;
            };
            mobile: {
                status: string;
                mobile_international: string | null;
            };
            job_history: Array<{
                title: string;
                company_name: string;
                start_year: number;
                start_month: number | null;
                end_year: number | null;
                end_month: number | null;
                current: boolean;
                duration_in_months: number;
            }>;
        };
        company: {
            name: string;
            description: string;
            industry: string;
            employee_count: number;
            website: string;
            linkedin_url: string;
            logo_url: string;
        };
    }

    const PeopleTabContent = ({ companyName }: { companyName: string }) => {
        const [page, setPage] = useState(1);
        const [loading, setLoading] = useState(false);
        const [results, setResults] = useState<ProspeoResult[]>([]);
        const [totalPages, setTotalPages] = useState(1);
        const [totalResults, setTotalResults] = useState(0);
        const [selectedPerson, setSelectedPerson] = useState<ProspeoResult | null>(null);
        const [enrichingIds, setEnrichingIds] = useState<Set<string>>(new Set());

        const enrichPerson = async (e: React.MouseEvent, person: ProspeoResult['person']) => {
            e.stopPropagation();

            if (!person.linkedin_url) {
                toast.error("LinkedIn URL is required to enrich");
                return;
            }

            setEnrichingIds(prev => new Set(prev).add(person.person_id));

            try {
                const data = await apiClient.post<any>("/person/enrich", {
                    profile: person.linkedin_url,
                    first_name: person.first_name,
                    last_name: person.last_name,
                    company: companyName, // From component props
                    location: [person.location?.city, person.location?.state, person.location?.country].filter(Boolean).join(", ") || undefined,
                    min_likelihood: 6,
                    data_include: "work_email,mobile_phone"
                });

                if (data && data.success && data.data) {
                    const workEmail = data.data.work_email;
                    const personalEmail = data.data.personal_emails?.[0];
                    const bestEmail = workEmail || personalEmail || null;
                    const mobile = data.data.mobile_phone || null;

                    setResults(prevResults => prevResults.map(r => {
                        if (r.person.person_id === person.person_id) {
                            return {
                                ...r,
                                person: {
                                    ...r.person,
                                    email: {
                                        status: bestEmail ? 'VERIFIED' : 'UNAVAILABLE',
                                        email: bestEmail
                                    },
                                    mobile: {
                                        status: mobile ? 'VERIFIED' : 'UNAVAILABLE',
                                        mobile_international: mobile
                                    }
                                }
                            };
                        }
                        return r;
                    }));

                    // Update selectedPerson too if they are currently viewing it
                    setSelectedPerson(prev => {
                        if (prev && prev.person.person_id === person.person_id) {
                            return {
                                ...prev,
                                person: {
                                    ...prev.person,
                                    email: {
                                        status: bestEmail ? 'VERIFIED' : 'UNAVAILABLE',
                                        email: bestEmail
                                    },
                                    mobile: {
                                        status: mobile ? 'VERIFIED' : 'UNAVAILABLE',
                                        mobile_international: mobile
                                    }
                                }
                            };
                        }
                        return prev;
                    });

                    if (bestEmail || mobile) {
                        toast.success(`Successfully enriched ${person.first_name}`);
                    } else {
                        toast.info(`No contact info found for ${person.first_name}`);
                    }
                } else {
                    toast.error("Failed to enrich person");
                }
            } catch (error) {
                console.error("Enrichment failed:", error);
                toast.error("Failed to connect to enrichment service");
            } finally {
                setEnrichingIds(prev => {
                    const next = new Set(prev);
                    next.delete(person.person_id);
                    return next;
                });
            }
        };

        const fetchPeople = async (pageNum: number) => {
            setLoading(true);
            try {
                const data = await apiClient.post<any>("/person/search-prospeo", {
                    page: pageNum,
                    filters: {
                        company: {
                            names: {
                                include: [companyName]
                            }
                        }
                    }
                });

                if (data.error && data.error_code === "NO_RESULTS") {
                    setResults([]);
                    setTotalPages(1);
                    setTotalResults(0);
                } else if (!data.error && data.results) {
                    setResults(data.results);
                    setTotalPages(data.pagination?.total_page || 1);
                    setTotalResults(data.pagination?.total_count || 0);
                    setTotalPages(1);
                    setTotalResults(0);
                } else {
                    console.error("Prospeo API Error:", data);
                    setResults([]);
                    setTotalPages(1);
                    setTotalResults(0);
                }
            } catch (error) {
                console.error("Failed to fetch people:", error);
            } finally {
                setLoading(false);
            }
        };

        useEffect(() => {
            if (companyName) {
                setPage(1);
                fetchPeople(1);
                setSelectedPerson(null);
            }
        }, [companyName]);

        if (selectedPerson) {
            const { person, company } = selectedPerson;
            const loc = [person.location?.city, person.location?.country].filter(Boolean).join(", ");
            return (
                <div className="bg-white dark:bg-card p-6 rounded-md shadow-sm border border-border/60 mb-10 animate-in fade-in zoom-in-95 duration-200">
                    <Button variant="ghost" size="sm" onClick={() => setSelectedPerson(null)} className="mb-4 text-muted-foreground hover:text-foreground -ml-2">
                        <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to list
                    </Button>

                    <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-8 pb-6 border-b border-border/40">
                        <div className="flex items-start gap-5">
                            <div className="h-20 w-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-primary font-bold text-3xl shrink-0 uppercase border border-primary/10 shadow-sm mt-1">
                                {person.first_name?.[0]}{person.last_name?.[0]}
                            </div>
                            <div className="flex flex-col">
                                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                                    {person.full_name}
                                    {person.linkedin_url && (
                                        <a href={person.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground/70 hover:text-[#0a66c2] transition-colors bg-muted/40 p-1.5 rounded-md hover:bg-[#0a66c2]/10" title="View LinkedIn Profile">
                                            <Linkedin className="h-4 w-4" />
                                        </a>
                                    )}
                                </h2>

                                {person.current_job_title && (
                                    <div className="text-[15px] font-semibold text-foreground/80 mt-1 flex items-center gap-2">
                                        <Briefcase className="h-4 w-4 text-primary/70" />
                                        {person.current_job_title}
                                    </div>
                                )}

                                {person.headline && person.headline !== person.current_job_title && (
                                    <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed max-w-xl">
                                        {person.headline}
                                    </p>
                                )}

                                {loc && (
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mt-3 bg-muted/30 w-fit px-2.5 py-1 rounded-md border border-border/40">
                                        <MapPin className="h-3.5 w-3.5 text-muted-foreground/70" />
                                        {loc}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-row md:flex-col items-center md:items-end gap-2.5 shrink-0 mt-2 md:mt-0">
                            {person.email?.status === 'VERIFIED' && person.email?.email ? (
                                <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 flex items-center gap-2 px-3.5 py-2 hover:bg-emerald-500/20 shadow-sm transition-all text-sm font-medium cursor-pointer w-full md:w-auto justify-center" onClick={() => {
                                    navigator.clipboard.writeText(person.email.email!);
                                    toast.success("Email copied to clipboard");
                                }}>
                                    <Mail className="h-4 w-4" />
                                    {person.email.email}
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="bg-muted/40 text-muted-foreground/60 border-border/50 flex items-center gap-2 px-3.5 py-2 text-sm font-medium w-full md:w-auto justify-center">
                                    <Mail className="h-4 w-4 opacity-70" />
                                    No Email
                                </Badge>
                            )}

                            {person.mobile?.status === 'VERIFIED' && person.mobile?.mobile_international ? (
                                <Badge className="bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800 flex items-center gap-2 px-3.5 py-2 hover:bg-blue-500/20 shadow-sm transition-all text-sm font-medium cursor-pointer w-full md:w-auto justify-center" onClick={() => {
                                    navigator.clipboard.writeText(person.mobile.mobile_international!);
                                    toast.success("Phone copied to clipboard");
                                }}>
                                    <Phone className="h-4 w-4" />
                                    {person.mobile.mobile_international}
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="bg-muted/40 text-muted-foreground/60 border-border/50 flex items-center gap-2 px-3.5 py-2 text-sm font-medium w-full md:w-auto justify-center">
                                    <Phone className="h-4 w-4 opacity-70" />
                                    No Phone
                                </Badge>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div>
                            <h3 className="text-lg font-bold text-foreground mb-4">Job History</h3>
                            {person.job_history && person.job_history.length > 0 ? (
                                <div className="space-y-4">
                                    {person.job_history.map((job, idx) => (
                                        <div key={idx} className="relative pl-6 before:absolute before:left-2.5 before:top-2 before:bottom-[-1rem] before:w-px before:bg-border/60 last:before:hidden">
                                            <div className={`absolute left-0 top-1.5 h-5 w-5 rounded-full border-4 border-background flex items-center justify-center ${job.current ? 'bg-primary' : 'bg-muted-foreground/30'}`}></div>
                                            <h4 className="font-semibold text-foreground text-sm">{job.title}</h4>
                                            <p className="text-[13px] text-muted-foreground font-medium">{job.company_name}</p>
                                            <p className="text-xs text-muted-foreground/80 mt-0.5">
                                                {job.start_month ? `${job.start_month}/` : ''}{job.start_year} - {job.current ? 'Present' : (job.end_year ? `${job.end_month ? job.end_month + '/' : ''}${job.end_year}` : 'Unknown')}
                                                {job.duration_in_months ? ` (${Math.floor(job.duration_in_months / 12)}y ${job.duration_in_months % 12}m)` : ''}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">No job history available.</p>
                            )}
                        </div>

                        <div>
                            <h3 className="text-lg font-bold text-foreground mb-4">Company Details</h3>
                            {company ? (
                                <Card className="shadow-none border-border/60 bg-muted/10">
                                    <CardContent className="p-5">
                                        <div className="flex items-start gap-4 mb-4">
                                            {company.logo_url && (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={company.logo_url} alt={company.name} className="h-12 w-12 rounded-md border border-border/40 object-contain bg-white" />
                                            )}
                                            <div>
                                                <h4 className="font-bold text-foreground">{company.name}</h4>
                                                <p className="text-sm text-muted-foreground flex items-center gap-2 mt-0.5">
                                                    {company.industry} • {company.employee_count} employees
                                                </p>
                                                <div className="flex items-center gap-2 mt-2">
                                                    {company.website && (
                                                        <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                                                            <LinkIcon className="h-3 w-3" /> Website
                                                        </a>
                                                    )}
                                                    {company.linkedin_url && (
                                                        <a href={company.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[#0a66c2] hover:underline flex items-center gap-1">
                                                            <Briefcase className="h-3 w-3" /> LinkedIn
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        {company.description && (
                                            <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed border-t border-border/40 pt-4 mt-2">
                                                {company.description}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            ) : (
                                <p className="text-sm text-muted-foreground">No company details available in response.</p>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="bg-white dark:bg-card rounded-md shadow-sm border border-border/60 mb-10 overflow-hidden">
                <div className="p-6 pb-4 flex items-center justify-between border-b border-border/40 bg-muted/10">
                    <h3 className="text-lg font-bold text-foreground flex items-center">
                        People <Badge variant="secondary" className="ml-3 font-bold bg-primary/15 text-primary rounded-full px-2.5">{totalResults}</Badge>
                    </h3>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                        <p className="text-sm font-medium text-muted-foreground">Searching for people at {companyName}...</p>
                    </div>
                ) : results.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Users className="h-16 w-16 text-muted-foreground/30 mb-5" />
                        <p className="text-lg font-bold text-foreground mb-1">No people found</p>
                        <p className="text-sm text-muted-foreground">We couldn't find any employee data for {companyName}.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-muted/20 border-b border-border/60 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                    <th className="py-3 px-6 font-semibold">Employee</th>
                                    {/* <th className="py-3 px-6 font-semibold">Job Title</th> */}
                                    <th className="py-3 px-6 font-semibold">Location</th>
                                    <th className="py-3 px-6 font-semibold text-center">Enrich</th>
                                    <th className="py-3 px-6 font-semibold text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/40 text-sm">
                                {results.map((result) => {
                                    const { person } = result;
                                    const loc = [person.location?.city, person.location?.country].filter(Boolean).join(", ");
                                    return (
                                        <tr key={person.person_id} className="hover:bg-muted/30 transition-colors group cursor-pointer" onClick={() => setSelectedPerson(result)}>
                                            <td className="py-4 px-6 max-w-100">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0 uppercase border border-primary/20">
                                                        {person.first_name?.[0]}{person.last_name?.[0]}
                                                    </div>

                                                    <div className="min-w-0">
                                                        <div className="font-bold text-foreground flex items-center gap-1.5 group-hover:text-primary transition-colors break-words whitespace-normal">
                                                            {person.full_name}
                                                        </div>

                                                        <div
                                                            className="font-medium text-muted-foreground break-words whitespace-normal"
                                                            title={person.current_job_title || person.headline}
                                                        >
                                                            {person.current_job_title || person.headline || "-"}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 w-50">
                                                <div className="text-muted-foreground flex items-start gap-1.5 text-xs font-medium whitespace-normal break-words">
                                                    {loc ? (
                                                        <>
                                                            <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                                                            <span>{loc}</span>
                                                        </>
                                                    ) : (
                                                        "-"
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-center">
                                                {/* enrich */}
                                                {(person.email?.status === 'VERIFIED' && person.email?.email) || (person.mobile?.status === 'VERIFIED' && person.mobile?.mobile_international) ? (
                                                    <div className="flex items-center justify-center gap-2">
                                                        {person.email?.status === 'VERIFIED' ? (
                                                            <div title={person.email.email || "Email Verified"} className="h-7 w-7 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center border border-emerald-500/20">
                                                                <Mail className="h-3.5 w-3.5" />
                                                            </div>
                                                        ) : (
                                                            <div title="No Email" className="h-7 w-7 rounded-full bg-muted text-muted-foreground/50 flex items-center justify-center">
                                                                <Mail className="h-3.5 w-3.5 opacity-50" />
                                                            </div>
                                                        )}
                                                        {person.mobile?.status === 'VERIFIED' ? (
                                                            <div title={person.mobile.mobile_international || "Phone Verified"} className="h-7 w-7 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center border border-blue-500/20">
                                                                <Phone className="h-3.5 w-3.5" />
                                                            </div>
                                                        ) : (
                                                            <div title="No Phone" className="h-7 w-7 rounded-full bg-muted text-muted-foreground/50 flex items-center justify-center">
                                                                <Phone className="h-3.5 w-3.5 opacity-50" />
                                                            </div>
                                                        )}
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            className="text-xs font-semibold px-4 rounded-full h-8 bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                                                            onClick={(e) => enrichPerson(e, person)}
                                                            disabled={enrichingIds.has(person.person_id) || !person.linkedin_url}
                                                            title={!person.linkedin_url ? "LinkedIn URL required to enrich" : "Find email & phone"}
                                                        >
                                                            {enrichingIds.has(person.person_id) ? (
                                                                <><Loader2 className="h-3 w-3 mr-1.5 animate-spin" /> Enriching</>
                                                            ) : (
                                                                <><Sparkles className="h-3 w-3 mr-1.5" /> Enrich</>
                                                            )}
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <div className="flex justify-center">
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            className="text-xs font-semibold px-4 rounded-full h-8 bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                                                            onClick={(e) => enrichPerson(e, person)}
                                                            disabled={enrichingIds.has(person.person_id) || !person.linkedin_url}
                                                            title={!person.linkedin_url ? "LinkedIn URL required to enrich" : "Find email & phone"}
                                                        >
                                                            {enrichingIds.has(person.person_id) ? (
                                                                <><Loader2 className="h-3 w-3 mr-1.5 animate-spin" /> Enriching</>
                                                            ) : (
                                                                <><Sparkles className="h-3 w-3 mr-1.5" /> Enrich</>
                                                            )}
                                                        </Button>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-4 px-6 text-right">
                                                <Button variant="ghost" size="sm" className="text-xs font-bold" onClick={(e) => { e.stopPropagation(); setSelectedPerson(result); }}>
                                                    View
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {totalPages > 1 && !loading && results.length > 0 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-border/40 bg-muted/10">
                        <Button
                            variant="outline"
                            size="sm"
                            className="font-medium bg-white dark:bg-card"
                            disabled={page === 1}
                            onClick={() => {
                                const newPage = page - 1;
                                setPage(newPage);
                                fetchPeople(newPage);
                            }}
                        >
                            Previous Page
                        </Button>
                        <div className="text-xs font-semibold text-muted-foreground">
                            Page {page} of {totalPages}
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="font-medium bg-white dark:bg-card"
                            disabled={page === totalPages}
                            onClick={() => {
                                const newPage = page + 1;
                                setPage(newPage);
                                fetchPeople(newPage);
                            }}
                        >
                            Next Page
                        </Button>
                    </div>
                )}
            </div>
        );
    };
