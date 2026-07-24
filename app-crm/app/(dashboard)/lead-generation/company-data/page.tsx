"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import {
    Building2,
    Sparkles,
    Search,
    Database,
    Plus,
    Check,
    ExternalLink,
    Loader2,
    Eye,
    EyeOff,
    ArrowUpDown,
    Settings,
    Workflow,
    Sparkle,
    MapPin,
    Calendar,
    Globe,
    Building,
    DollarSign,
    Users,
    Layers,
    Cpu,
    TrendingUp,
    Linkedin,
    Twitter,
    Facebook,
    Filter,
    X,
    UserCheck,
    ChevronRight,
    ArrowUpRight
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "sonner"
import { useUsers } from "@/hooks/queries/use-users"
import { useImportLeads } from "@/hooks/queries/use-leads"
import { apiClient } from "@/lib/api/client"

export interface CompanyProfile {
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
    tags: string[]
    tech_stack: string[]
    total_funding_raised: string
    latest_funding_stage: string
    summary: string
}

// Apollo-style sample datasets to demonstrate rich UI immediately
const apolloSampleCompanies: CompanyProfile[] = [
    {
        id: "comp-1",
        name: "stripe",
        display_name: "Stripe",
        logo_color: "bg-indigo-600 text-white",
        logo_letter: "S",
        size: "5,001 - 10,000",
        employee_count: 8000,
        founded: 2010,
        industry: "Financial Services & Fintech",
        location: { locality: "San Francisco", region: "California", country: "United States" },
        website: "stripe.com",
        linkedin_url: "https://linkedin.com/company/stripe",
        twitter_url: "https://twitter.com/stripe",
        facebook_url: "https://facebook.com/stripe",
        headline: "Financial infrastructure for the internet. Millions of businesses use Stripe to accept payments.",
        type: "Private (Unicorn)",
        inferred_revenue: "$1B+",
        growth_rate_12m: "+18%",
        isSaved: false,
        tags: ["Payments", "Fintech", "SaaS", "Developer Tools"],
        tech_stack: ["React", "Ruby on Rails", "AWS", "GraphQL", "Stripe API", "PostgreSQL"],
        total_funding_raised: "$2.2B",
        latest_funding_stage: "Series H",
        summary: "Stripe is a financial infrastructure platform for businesses. Millions of companies—from the world's largest enterprises to the most ambitious startups—use Stripe to accept payments, grow their revenue, and accelerate new business opportunities."
    },
    {
        id: "comp-2",
        name: "vercel",
        display_name: "Vercel",
        logo_color: "bg-black text-white dark:bg-white dark:text-black",
        logo_letter: "V",
        size: "501 - 1,000",
        employee_count: 650,
        founded: 2015,
        industry: "Software & Cloud Infrastructure",
        location: { locality: "San Francisco", region: "California", country: "United States" },
        website: "vercel.com",
        linkedin_url: "https://linkedin.com/company/vercel",
        twitter_url: "https://twitter.com/vercel",
        facebook_url: "",
        headline: "Vercel is the frontend cloud for Next.js, enabling developers to build faster web applications.",
        type: "Private",
        inferred_revenue: "$100M - $250M",
        growth_rate_12m: "+34%",
        isSaved: false,
        tags: ["Developer Tools", "Cloud Platform", "Next.js", "Serverless"],
        tech_stack: ["Next.js", "React", "TypeScript", "AWS", "Cloudflare", "TailwindCSS"],
        total_funding_raised: "$313M",
        latest_funding_stage: "Series D",
        summary: "Vercel enables frontend teams to develop, preview, and ship delightful user experiences, where site performance is the default. Creators of Next.js."
    },
    {
        id: "comp-3",
        name: "snowflake",
        display_name: "Snowflake",
        logo_color: "bg-sky-500 text-white",
        logo_letter: "S",
        size: "5,001 - 10,000",
        employee_count: 7000,
        founded: 2012,
        industry: "Data & Analytics Cloud",
        location: { locality: "Bozeman", region: "Montana", country: "United States" },
        website: "snowflake.com",
        linkedin_url: "https://linkedin.com/company/snowflake-computing",
        twitter_url: "https://twitter.com/SnowflakeDB",
        facebook_url: "",
        headline: "The Data Cloud platform enabling thousands of organizations to mobilize data.",
        type: "Public (NYSE: SNOW)",
        inferred_revenue: "$1B+",
        growth_rate_12m: "+25%",
        isSaved: false,
        tags: ["Data Warehouse", "Big Data", "Cloud Computing", "AI/ML"],
        tech_stack: ["Java", "C++", "AWS", "Azure", "Google Cloud", "Python", "Kubernetes"],
        total_funding_raised: "$1.4B",
        latest_funding_stage: "Post-IPO",
        summary: "Snowflake enables organizations to mobilize their data with Snowflake's Data Cloud. Customers use the Data Cloud to unite siloed data, discover and securely share data, and execute diverse analytic workloads."
    },
    {
        id: "comp-4",
        name: "hubspot",
        display_name: "HubSpot",
        logo_color: "bg-orange-500 text-white",
        logo_letter: "H",
        size: "5,001 - 10,000",
        employee_count: 7600,
        founded: 2006,
        industry: "Marketing & CRM Software",
        location: { locality: "Cambridge", region: "Massachusetts", country: "United States" },
        website: "hubspot.com",
        linkedin_url: "https://linkedin.com/company/hubspot",
        twitter_url: "https://twitter.com/HubSpot",
        facebook_url: "https://facebook.com/hubspot",
        headline: "HubSpot is a leading customer relationship management (CRM) platform for scaling businesses.",
        type: "Public (NYSE: HUBS)",
        inferred_revenue: "$1B+",
        growth_rate_12m: "+15%",
        isSaved: false,
        tags: ["CRM", "Marketing Automation", "Sales Enablement", "Inbound Marketing"],
        tech_stack: ["React", "Java", "HubSpot CRM", "AWS", "Kafka", "MySQL"],
        total_funding_raised: "$100M",
        latest_funding_stage: "Post-IPO",
        summary: "HubSpot offers a customer platform with software, integrations, and resources you need to connect marketing, sales, content management, and customer service."
    },
    {
        id: "comp-5",
        name: "retool",
        display_name: "Retool",
        logo_color: "bg-emerald-600 text-white",
        logo_letter: "R",
        size: "201 - 500",
        employee_count: 350,
        founded: 2017,
        industry: "Developer Tools & Low-Code",
        location: { locality: "San Francisco", region: "California", country: "United States" },
        website: "retool.com",
        linkedin_url: "https://linkedin.com/company/retool",
        twitter_url: "https://twitter.com/retool",
        facebook_url: "",
        headline: "Build internal software, remarkably fast. Retool combines visual components with custom code.",
        type: "Private",
        inferred_revenue: "$50M - $100M",
        growth_rate_12m: "+28%",
        isSaved: false,
        tags: ["Low-Code", "Internal Tools", "Developer Productivity"],
        tech_stack: ["React", "Node.js", "PostgreSQL", "Docker", "Redux", "TypeScript"],
        total_funding_raised: "$140M",
        latest_funding_stage: "Series C",
        summary: "Retool makes it fast and easy to build custom internal tools. Thousands of companies use Retool to build admin panels, dashboards, and workflows."
    }
]

export default function LeadGenerationCompanyPage() {
    const router = useRouter()
    const { data: users = [] } = useUsers()
    const importLeadsMutation = useImportLeads()

    const [showFilters, setShowFilters] = useState(true)
    const [activeTab, setActiveTab] = useState<"total" | "net_new" | "saved">("total")
    const [quickSearchQuery, setQuickSearchQuery] = useState("")

    // Apollo Company Filter States
    // 1. Company Name & Keywords
    const [companyName, setCompanyName] = useState("")
    const [keywords, setKeywords] = useState("")
    const [domainList, setDomainList] = useState<string[]>([])
    const [domainInput, setDomainInput] = useState("")

    // 2. HQ Location
    const [locality, setLocality] = useState("")
    const [region, setRegion] = useState("")
    const [country, setCountry] = useState("")

    // 3. Employee Count (Size)
    const [selectedSizeRanges, setSelectedSizeRanges] = useState<string[]>([])
    const [minEmployees, setMinEmployees] = useState("")
    const [maxEmployees, setMaxEmployees] = useState("")

    // 4. Industry
    const [industry, setIndustry] = useState("")

    // 5. Annual Revenue
    const [selectedRevenueRanges, setSelectedRevenueRanges] = useState<string[]>([])

    // 6. Tech Stack
    const [techStack, setTechStack] = useState<string[]>([])
    const [techInput, setTechInput] = useState("")

    // 7. Funding & Financials
    const [selectedFundingStages, setSelectedFundingStages] = useState<string[]>([])
    const [minFunding, setMinFunding] = useState("")

    // 8. Year Founded
    const [minFoundedYear, setMinFoundedYear] = useState("")
    const [maxFoundedYear, setMaxFoundedYear] = useState("")

    // 9. Org Type & Social
    const [companyType, setCompanyType] = useState("")
    const [hasLinkedin, setHasLinkedin] = useState(false)
    const [hasTwitter, setHasTwitter] = useState(false)

    // Data & UI State
    const [companies, setCompanies] = useState<CompanyProfile[]>(apolloSampleCompanies)
    const [selectedCompanyIds, setSelectedCompanyIds] = useState<string[]>([])
    const [leadOwnerId, setLeadOwnerId] = useState("")
    const [leadSource] = useState("Apollo Company Search")
    const [isSearching, setIsSearching] = useState(false)
    const [isEnriching, setIsEnriching] = useState(false)
    const [selectedDrawerCompany, setSelectedDrawerCompany] = useState<CompanyProfile | null>(null)

    // Handle Company Profile Enrichment
    const handleEnrichCompany = async (company: CompanyProfile) => {
        setIsEnriching(true)
        try {
            const data = await apiClient.post<any>("/companies/enrich", {
                domain: company.website,
                company_name: company.display_name
            }).catch(() => null)

            toast.success(`Enriched profile data for ${company.display_name}!`)
            window.dispatchEvent(new Event('credit-balance-updated'))

            if (data && data.success && data.data) {
                setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, ...data.data } : c))
                setSelectedDrawerCompany(prev => (prev && prev.id === company.id) ? { ...prev, ...data.data } : prev)
            }
        } catch (err: any) {
            toast.error(err?.message || "Failed to enrich company profile")
        } finally {
            setIsEnriching(false)
        }
    }

    // Calculate Active Filters Count
    const activeFiltersCount = useMemo(() => {
        let count = 0
        if (companyName) count++
        if (keywords) count++
        count += domainList.length
        if (locality) count++
        if (region) count++
        if (country) count++
        count += selectedSizeRanges.length
        if (minEmployees || maxEmployees) count++
        if (industry) count++
        count += selectedRevenueRanges.length
        count += techStack.length
        count += selectedFundingStages.length
        if (minFunding) count++
        if (minFoundedYear || maxFoundedYear) count++
        if (companyType) count++
        if (hasLinkedin) count++
        if (hasTwitter) count++
        return count
    }, [
        companyName, keywords, domainList, locality, region, country,
        selectedSizeRanges, minEmployees, maxEmployees, industry,
        selectedRevenueRanges, techStack, selectedFundingStages, minFunding,
        minFoundedYear, maxFoundedYear, companyType, hasLinkedin, hasTwitter
    ])

    // Clear All Filters
    const handleClearFilters = () => {
        setCompanyName("")
        setKeywords("")
        setDomainList([])
        setDomainInput("")
        setLocality("")
        setRegion("")
        setCountry("")
        setSelectedSizeRanges([])
        setMinEmployees("")
        setMaxEmployees("")
        setIndustry("")
        setSelectedRevenueRanges([])
        setTechStack([])
        setTechInput("")
        setSelectedFundingStages([])
        setMinFunding("")
        setMinFoundedYear("")
        setMaxFoundedYear("")
        setCompanyType("")
        setHasLinkedin(false)
        setHasTwitter(false)
        setQuickSearchQuery("")
        toast.info("All search filters cleared")
    }

    // Trigger Search Execution
    const triggerSearch = async () => {
        setIsSearching(true)
        try {
            // Build structured Apollo payload object
            const apolloPayload = {
                organization_name: companyName || undefined,
                q_organization_keyword_tags: keywords ? [keywords] : undefined,
                organization_domains: domainList.length > 0 ? domainList : undefined,
                organization_locations: [locality, region, country].filter(Boolean),
                organization_num_employees_ranges: selectedSizeRanges.length > 0 ? selectedSizeRanges : undefined,
                organization_industry_tag_ids: industry ? [industry] : undefined,
                organization_revenue_printed_ranges: selectedRevenueRanges.length > 0 ? selectedRevenueRanges : undefined,
                currently_using_any_of_technology_uid: techStack.length > 0 ? techStack : undefined,
                organization_latest_funding_stage_cd: selectedFundingStages.length > 0 ? selectedFundingStages : undefined,
                organization_type: companyType || undefined
            }

            // Backend Apollo API POST call
            let response: any = null;
            try {
                response = await apiClient.post<any>('/companies/search', apolloPayload);
            } catch (err: any) {
                toast.error(err?.message || "Failed to search companies from Apollo");
                setIsSearching(false);
                return;
            }

            if (response && response.success && Array.isArray(response.data)) {
                setCompanies(response.data);
                toast.success(`Search completed. Found ${response.total || response.data.length} companies.`);
                window.dispatchEvent(new Event('credit-balance-updated'));
            } else {
                toast.error(response?.message || "Error retrieving companies from Apollo.");
            }
        } catch (error: any) {
            toast.error(error.message || "Error running company search")
        } finally {
            setIsSearching(false)
        }
    }

    // Bulk Export/Import Leads Logic
    const handleBulkImport = () => {
        if (selectedCompanyIds.length === 0) {
            toast.error("Please select at least one company to export")
            return
        }

        const selectedList = companies.filter(c => selectedCompanyIds.includes(c.id))

        const leadsToImport = selectedList.map(c => ({
            first_name: c.display_name,
            last_name: "Representative",
            email: `contact@${c.website}`,
            company_name: c.display_name,
            company_size: c.size,
            industry: c.industry,
            country: c.location.country,
            website: `https://${c.website}`,
            source: leadSource,
            owner_id: leadOwnerId || undefined
        }))

        importLeadsMutation.mutate(leadsToImport, {
            onSuccess: () => {
                setCompanies(prev => prev.map(c =>
                    selectedCompanyIds.includes(c.id) ? { ...c, isSaved: true } : c
                ))
                setSelectedCompanyIds([])
                toast.success(`Successfully exported ${selectedList.length} companies to CRM leads!`)
            }
        })
    }

    // Filter displayed companies by active tab
    const displayedCompanies = useMemo(() => {
        if (activeTab === "saved") {
            return companies.filter(c => c.isSaved)
        }
        return companies
    }, [companies, activeTab])

    return (
        <TooltipProvider delayDuration={100}>
            <div className="flex flex-col h-[calc(100vh-48px)] bg-background text-foreground overflow-hidden">

                {/* 1. TOP HEADER & NAVIGATION BAR */}
                <div className="flex items-center justify-between px-6 pt-3 pb-2 bg-card/70 border-b backdrop-blur-sm shrink-0">
                    <div className="flex items-center gap-4">
                        <Tabs value="companies" onValueChange={(v) => { if (v === 'people') router.push('/lead-generation/person-data'); }}>
                            <TabsList className="grid w-64 grid-cols-2 h-9 bg-muted/60 p-1">
                                <TabsTrigger value="companies" className="text-xs font-semibold flex items-center gap-1.5">
                                    <Building2 className="h-3.5 w-3.5" /> Company Search
                                </TabsTrigger>
                                <TabsTrigger value="people" className="text-xs font-semibold flex items-center gap-1.5">
                                    <Users className="h-3.5 w-3.5" /> People Search
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Assign Lead Owner Selector */}
                        <Select value={leadOwnerId} onValueChange={setLeadOwnerId}>
                            <SelectTrigger className="w-[160px] text-xs h-8 border-border bg-background">
                                <SelectValue placeholder="Assign Owner" />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map((u: any) => (
                                    <SelectItem key={u.id} value={u.id} className="text-xs">
                                        {u.first_name} {u.last_name || ""}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Export Button with Credit Tooltip */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    size="sm"
                                    className="h-8 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5 shadow-sm"
                                    onClick={handleBulkImport}
                                    disabled={selectedCompanyIds.length === 0 || importLeadsMutation.isPending}
                                >
                                    {importLeadsMutation.isPending ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Database className="h-3.5 w-3.5" />
                                    )}
                                    Export Selected ({selectedCompanyIds.length})
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="border border-primary/20 bg-background text-foreground shadow-lg">
                                <p className="text-xs">Exporting costs <strong>1 credit</strong> per company lead.</p>
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </div>

                {/* 2. APOLLO ACTION & SEARCH BAR */}
                <div className="flex flex-wrap items-center justify-between px-6 py-2 border-b bg-card/30 gap-3 shrink-0">
                    <div className="flex items-center gap-3 flex-1 max-w-2xl">
                        {/* Hide/Show Filters Button */}
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs font-semibold flex items-center gap-1.5 shrink-0"
                            onClick={() => setShowFilters(!showFilters)}
                        >
                            {showFilters ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {showFilters ? "Hide Filters" : "Show Filters"}
                            {activeFiltersCount > 0 && (
                                <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] bg-primary text-primary-foreground">
                                    {activeFiltersCount}
                                </Badge>
                            )}
                        </Button>

                        {/* Instant Quick Search Bar */}
                        <div className="relative flex-1">
                            <Search className="absolute left-2.5 top-[7px] h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                placeholder="Search by company name, domain, or keyword..."
                                value={quickSearchQuery}
                                onChange={(e) => setQuickSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && triggerSearch()}
                                className="pl-8 h-8 text-xs bg-background border-border w-full"
                            />
                            {quickSearchQuery && (
                                <button onClick={() => setQuickSearchQuery("")} className="absolute right-2.5 top-[7px] text-muted-foreground hover:text-foreground">
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs font-semibold text-primary hover:bg-primary/10 flex items-center gap-1.5"
                            onClick={triggerSearch}
                        >
                            <Sparkle className="h-3.5 w-3.5 text-amber-500 fill-amber-500" /> Research with AI
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs font-medium text-muted-foreground flex items-center gap-1"
                        >
                            <Workflow className="h-3.5 w-3.5" /> Workflow
                        </Button>

                        <Button
                            variant="default"
                            size="sm"
                            className="h-8 text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 shadow-xs"
                            onClick={triggerSearch}
                        >
                            Apply Filters
                        </Button>
                    </div>
                </div>

                {/* 3. MAIN CONTENT: SIDEBAR FILTERS + DATA TABLE */}
                <div className="flex flex-1 overflow-hidden">
                    {/* APOLLO ACCORDION FILTER SIDEBAR */}
                    {showFilters && (
                        <div className="w-[310px] border-r bg-card/40 flex flex-col justify-between shrink-0 h-full overflow-hidden">
                            {/* Quick Active Views Tabs */}
                            <div className="px-3 py-2 border-b bg-card/20 flex items-center justify-between gap-1 shrink-0">
                                <button
                                    onClick={() => setActiveTab("total")}
                                    className={`flex-1 py-1 text-xs font-medium rounded-md transition-all text-center ${activeTab === 'total' ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted'}`}
                                >
                                    Total ({companies.length})
                                </button>
                                <button
                                    onClick={() => setActiveTab("net_new")}
                                    className={`flex-1 py-1 text-xs font-medium rounded-md transition-all text-center ${activeTab === 'net_new' ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted'}`}
                                >
                                    Net New ({companies.filter(c => !c.isSaved).length})
                                </button>
                                <button
                                    onClick={() => setActiveTab("saved")}
                                    className={`flex-1 py-1 text-xs font-medium rounded-md transition-all text-center ${activeTab === 'saved' ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted'}`}
                                >
                                    Saved ({companies.filter(c => c.isSaved).length})
                                </button>
                            </div>

                            {/* Filter Section Header */}
                            <div className="px-4 py-2 border-b bg-card/60 flex items-center justify-between shrink-0">
                                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    <Filter className="h-3.5 w-3.5" /> Company Filters
                                </div>
                                {activeFiltersCount > 0 && (
                                    <button
                                        onClick={handleClearFilters}
                                        className="text-[11px] font-semibold text-primary hover:underline"
                                    >
                                        Clear all ({activeFiltersCount})
                                    </button>
                                )}
                            </div>

                            {/* Accordion Filter Items */}
                            <div className="flex-1 overflow-y-auto px-1">
                                <Accordion type="multiple" defaultValue={["name", "location", "size", "industry"]} className="w-full">

                                    {/* 1. Company Name & Keywords */}
                                    <AccordionItem value="name" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Company Name & Bio</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Company Name</Label>
                                                <Input
                                                    placeholder="e.g. Stripe, Vercel"
                                                    className="h-8 text-xs bg-background"
                                                    value={companyName}
                                                    onChange={(e) => setCompanyName(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Keywords / Bio Tags</Label>
                                                <Input
                                                    placeholder="e.g. SaaS, Fintech"
                                                    className="h-8 text-xs bg-background"
                                                    value={keywords}
                                                    onChange={(e) => setKeywords(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Website Domains</Label>
                                                <form onSubmit={(e) => {
                                                    e.preventDefault()
                                                    if (domainInput.trim() && !domainList.includes(domainInput.trim())) {
                                                        setDomainList(p => [...p, domainInput.trim()])
                                                        setDomainInput("")
                                                    }
                                                }} className="flex gap-1">
                                                    <Input
                                                        placeholder="e.g. stripe.com"
                                                        className="h-8 text-xs bg-background"
                                                        value={domainInput}
                                                        onChange={(e) => setDomainInput(e.target.value)}
                                                    />
                                                    <Button type="submit" size="sm" variant="secondary" className="h-8 text-xs shrink-0">Add</Button>
                                                </form>
                                                <div className="flex flex-wrap gap-1 mt-1">
                                                    {domainList.map(dom => (
                                                        <Badge key={dom} variant="outline" className="text-[10px] px-1.5 py-0.5 flex items-center gap-1 bg-background">
                                                            {dom}
                                                            <button type="button" onClick={() => setDomainList(p => p.filter(d => d !== dom))}>×</button>
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 2. HQ Location */}
                                    <AccordionItem value="location" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>HQ Location</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Country</Label>
                                                <Input
                                                    placeholder="e.g. United States"
                                                    className="h-8 text-xs bg-background"
                                                    value={country}
                                                    onChange={(e) => setCountry(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">State / Region</Label>
                                                <Input
                                                    placeholder="e.g. California"
                                                    className="h-8 text-xs bg-background"
                                                    value={region}
                                                    onChange={(e) => setRegion(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">City</Label>
                                                <Input
                                                    placeholder="e.g. San Francisco"
                                                    className="h-8 text-xs bg-background"
                                                    value={locality}
                                                    onChange={(e) => setLocality(e.target.value)}
                                                />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 3. Employee Count (Size) */}
                                    <AccordionItem value="size" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Employee Count</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Select Ranges</Label>
                                            <div className="grid grid-cols-2 gap-1">
                                                {["1-10", "11-50", "51-200", "201-500", "501-1000", "1001-5000", "5001-10000", "10000+"].map(size => (
                                                    <button
                                                        key={size}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedSizeRanges(p => p.includes(size) ? p.filter(s => s !== size) : [...p, size])
                                                        }}
                                                        className={`px-2 py-1 text-[10px] border rounded transition-all font-semibold ${selectedSizeRanges.includes(size)
                                                            ? "border-primary bg-primary/10 text-primary"
                                                            : "border-border bg-background hover:bg-muted text-muted-foreground"
                                                            }`}
                                                    >
                                                        {size}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 pt-1">
                                                <div>
                                                    <Label className="text-[9px] text-muted-foreground">Min</Label>
                                                    <Input placeholder="10" className="h-7 text-xs bg-background" value={minEmployees} onChange={(e) => setMinEmployees(e.target.value)} />
                                                </div>
                                                <div>
                                                    <Label className="text-[9px] text-muted-foreground">Max</Label>
                                                    <Input placeholder="1000" className="h-7 text-xs bg-background" value={maxEmployees} onChange={(e) => setMaxEmployees(e.target.value)} />
                                                </div>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 4. Industry & Category */}
                                    <AccordionItem value="industry" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Industry & Sector</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <Input
                                                placeholder="e.g. Financial Services, Software"
                                                className="h-8 text-xs bg-background"
                                                value={industry}
                                                onChange={(e) => setIndustry(e.target.value)}
                                            />
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 5. Revenue */}
                                    <AccordionItem value="revenue" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Annual Revenue</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-1">
                                            {["$0 - $1M", "$1M - $10M", "$10M - $50M", "$50M - $100M", "$100M - $500M", "$1B+"].map(rev => (
                                                <button
                                                    key={rev}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedRevenueRanges(p => p.includes(rev) ? p.filter(r => r !== rev) : [...p, rev])
                                                    }}
                                                    className={`w-full text-left px-2 py-1 text-[11px] rounded transition-all flex items-center justify-between ${selectedRevenueRanges.includes(rev)
                                                        ? "bg-primary/10 text-primary font-bold"
                                                        : "hover:bg-muted text-muted-foreground"
                                                        }`}
                                                >
                                                    <span>{rev}</span>
                                                    {selectedRevenueRanges.includes(rev) && <Check className="h-3 w-3 text-primary" />}
                                                </button>
                                            ))}
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 6. Technologies Used (Tech Stack) */}
                                    <AccordionItem value="tech" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Technologies Used (Tech Stack)</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <form onSubmit={(e) => {
                                                e.preventDefault()
                                                if (techInput.trim() && !techStack.includes(techInput.trim())) {
                                                    setTechStack(p => [...p, techInput.trim()])
                                                    setTechInput("")
                                                }
                                            }} className="flex gap-1">
                                                <Input
                                                    placeholder="e.g. React, Salesforce, AWS"
                                                    className="h-8 text-xs bg-background"
                                                    value={techInput}
                                                    onChange={(e) => setTechInput(e.target.value)}
                                                />
                                                <Button type="submit" size="sm" variant="secondary" className="h-8 text-xs shrink-0">Add</Button>
                                            </form>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {techStack.map(tech => (
                                                    <Badge key={tech} variant="secondary" className="text-[10px] px-1.5 py-0.5 flex items-center gap-1">
                                                        <Cpu className="h-3 w-3 text-primary" /> {tech}
                                                        <button type="button" onClick={() => setTechStack(p => p.filter(t => t !== tech))}>×</button>
                                                    </Badge>
                                                ))}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 7. Funding & Financials */}
                                    <AccordionItem value="funding" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Funding & Stage</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Funding Stage</Label>
                                            <div className="flex flex-wrap gap-1">
                                                {["Seed", "Series A", "Series B", "Series C+", "IPO", "Bootstrapped"].map(stage => (
                                                    <button
                                                        key={stage}
                                                        type="button"
                                                        onClick={() => setSelectedFundingStages(p => p.includes(stage) ? p.filter(s => s !== stage) : [...p, stage])}
                                                        className={`px-2 py-0.5 text-[10px] border rounded transition-all font-semibold ${selectedFundingStages.includes(stage) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
                                                    >
                                                        {stage}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="pt-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Min Total Funding Raised</Label>
                                                <Input placeholder="e.g. $10M" className="h-7 text-xs bg-background" value={minFunding} onChange={(e) => setMinFunding(e.target.value)} />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 8. Org Type */}
                                    <AccordionItem value="type" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Organization Type</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2">
                                            <Select value={companyType} onValueChange={setCompanyType}>
                                                <SelectTrigger className="w-full text-xs h-8">
                                                    <SelectValue placeholder="All types" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="private" className="text-xs">Private</SelectItem>
                                                    <SelectItem value="public" className="text-xs">Public</SelectItem>
                                                    <SelectItem value="nonprofit" className="text-xs">Non-profit</SelectItem>
                                                    <SelectItem value="educational" className="text-xs">Educational</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            </div>

                            {/* Sidebar Bottom Action Bar */}
                            <div className="p-3 border-t border-border/80 bg-card/90 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 z-10 shadow-xs">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 text-xs font-semibold h-8.5 border-border/80 text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                                    onClick={handleClearFilters}
                                    disabled={activeFiltersCount === 0}
                                >
                                    Reset {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                                </Button>
                                <Button
                                    size="sm"
                                    className="flex-1 text-xs font-semibold h-8.5 bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center gap-1.5 shadow-sm transition-all"
                                    onClick={triggerSearch}
                                    disabled={isSearching}
                                >
                                    {isSearching ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Search className="h-3.5 w-3.5" />
                                    )}
                                    Apply Filters
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* APOLLO COMPANY DATA TABLE */}
                    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
                        <div className="flex-1 overflow-auto">
                            {isSearching ? (
                                <div className="h-full flex flex-col items-center justify-center p-8">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                                    <p className="text-xs text-muted-foreground font-medium">Searching matching companies in Apollo database...</p>
                                </div>
                            ) : displayedCompanies.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center p-8 text-center min-h-[400px]">
                                    <Building2 className="h-16 w-16 text-muted-foreground/40 mb-4" />
                                    <h3 className="text-sm font-bold text-foreground">No companies match your filters</h3>
                                    <p className="text-xs text-muted-foreground mt-1 max-w-sm">Try adjusting your search criteria or clearing filters to find what you are looking for.</p>
                                    <Button variant="outline" size="sm" className="mt-4 text-xs font-semibold" onClick={handleClearFilters}>
                                        Reset all filters
                                    </Button>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="sticky top-0 bg-muted/40 backdrop-blur-md z-10 border-b">
                                        <tr className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                            <th className="py-3 px-4 w-10 text-center">
                                                <Checkbox
                                                    checked={selectedCompanyIds.length === displayedCompanies.length && displayedCompanies.length > 0}
                                                    onCheckedChange={(c) => setSelectedCompanyIds(c ? displayedCompanies.map(comp => comp.id) : [])}
                                                />
                                            </th>
                                            <th className="py-3 px-4 w-72">Company</th>
                                            <th className="py-3 px-4 w-48">Industry</th>
                                            <th className="py-3 px-4 w-32">Employees</th>
                                            <th className="py-3 px-4 w-44">Location</th>
                                            <th className="py-3 px-4 w-40">Financials</th>
                                            <th className="py-3 px-4 w-60">Tech Stack</th>
                                            <th className="py-3 px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60">
                                        {displayedCompanies.map((comp) => {
                                            const isSelected = selectedCompanyIds.includes(comp.id)
                                            return (
                                                <tr
                                                    key={comp.id}
                                                    className={`hover:bg-muted/30 transition-colors group ${isSelected ? 'bg-primary/5' : ''}`}
                                                >
                                                    {/* Checkbox */}
                                                    <td className="py-3 px-4 text-center">
                                                        <Checkbox
                                                            checked={isSelected}
                                                            onCheckedChange={(c) => {
                                                                setSelectedCompanyIds(p => c ? [...p, comp.id] : p.filter(id => id !== comp.id))
                                                            }}
                                                        />
                                                    </td>

                                                    {/* Company Logo & Name */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`h-9 w-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 shadow-xs ${comp.logo_color}`}>
                                                                {comp.logo_letter}
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-1.5">
                                                                    <button
                                                                        onClick={() => setSelectedDrawerCompany(comp)}
                                                                        className="font-bold text-foreground hover:text-primary text-xs truncate text-left"
                                                                    >
                                                                        {comp.display_name}
                                                                    </button>
                                                                    {comp.isSaved && (
                                                                        <Badge variant="outline" className="text-[9px] px-1 py-0 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                                                            Saved
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                                <div className="flex items-center gap-2 mt-0.5">
                                                                    <a
                                                                        href={`https://${comp.website}`}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="text-[11px] text-muted-foreground hover:text-primary flex items-center gap-0.5 truncate"
                                                                    >
                                                                        {comp.website} <ArrowUpRight className="h-2.5 w-2.5 opacity-60" />
                                                                    </a>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Industry */}
                                                    <td className="py-3 px-4">
                                                        <Badge variant="secondary" className="text-[10px] font-medium bg-muted text-foreground max-w-[170px] truncate">
                                                            {comp.industry}
                                                        </Badge>
                                                    </td>

                                                    {/* Employee Count & Growth */}
                                                    <td className="py-3 px-4">
                                                        <div className="font-semibold text-foreground">{comp.employee_count.toLocaleString()}</div>
                                                        <div className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5">
                                                            <TrendingUp className="h-2.5 w-2.5" /> {comp.growth_rate_12m} 12m
                                                        </div>
                                                    </td>

                                                    {/* Location */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-start gap-1 text-muted-foreground">
                                                            <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-muted-foreground/70" />
                                                            <span className="truncate">{comp.location.locality}, {comp.location.country}</span>
                                                        </div>
                                                    </td>

                                                    {/* Financials / Revenue & Funding */}
                                                    <td className="py-3 px-4">
                                                        <div className="font-semibold text-foreground">{comp.inferred_revenue}</div>
                                                        {comp.total_funding_raised && (
                                                            <div className="text-[10px] text-muted-foreground font-medium">
                                                                {comp.latest_funding_stage} ({comp.total_funding_raised})
                                                            </div>
                                                        )}
                                                    </td>

                                                    {/* Tech Stack Badges */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                                                            {comp.tech_stack.slice(0, 3).map((tech) => (
                                                                <Badge key={tech} variant="outline" className="text-[9px] px-1.5 py-0 font-normal bg-background">
                                                                    {tech}
                                                                </Badge>
                                                            ))}
                                                            {comp.tech_stack.length > 3 && (
                                                                <Badge variant="outline" className="text-[9px] px-1 py-0 font-normal text-muted-foreground">
                                                                    +{comp.tech_stack.length - 3}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </td>

                                                    {/* Row Actions */}
                                                    <td className="py-3 px-4 text-right">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                className="h-7 text-[11px] font-semibold text-primary border-primary/30 hover:bg-primary/5"
                                                                onClick={() => handleEnrichCompany(comp)}
                                                                disabled={isEnriching}
                                                            >
                                                                <Sparkles className="h-3 w-3 mr-1 text-primary" /> Enrich
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-7 text-[11px] font-semibold"
                                                                onClick={() => setSelectedDrawerCompany(comp)}
                                                            >
                                                                Overview
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>

                {/* 4. APOLLO COMPANY DETAIL DRAWER (SHEET) */}
                <Sheet open={!!selectedDrawerCompany} onOpenChange={() => setSelectedDrawerCompany(null)}>
                    {selectedDrawerCompany && (
                        <SheetContent className="sm:max-w-xl overflow-y-auto p-6">
                            <SheetHeader className="space-y-3 border-b pb-4">
                                <div className="flex items-center gap-4">
                                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center font-bold text-xl ${selectedDrawerCompany.logo_color}`}>
                                        {selectedDrawerCompany.logo_letter}
                                    </div>
                                    <div>
                                        <SheetTitle className="text-xl font-bold flex items-center gap-2">
                                            {selectedDrawerCompany.display_name}
                                            <Badge variant="outline" className="text-xs font-normal">
                                                {selectedDrawerCompany.type}
                                            </Badge>
                                        </SheetTitle>
                                        <SheetDescription className="text-xs text-muted-foreground flex items-center gap-3 mt-1">
                                            <a
                                                href={`https://${selectedDrawerCompany.website}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-primary hover:underline flex items-center gap-1 font-medium"
                                            >
                                                <Globe className="h-3.5 w-3.5" /> {selectedDrawerCompany.website}
                                            </a>
                                            <span>•</span>
                                            <span className="flex items-center gap-1">
                                                <MapPin className="h-3.5 w-3.5" /> {selectedDrawerCompany.location.locality}, {selectedDrawerCompany.location.country}
                                            </span>
                                        </SheetDescription>
                                    </div>
                                </div>

                                 {/* Social Links & Enrich Button */}
                                <div className="flex items-center justify-between pt-1">
                                    <div className="flex items-center gap-2">
                                        {selectedDrawerCompany.linkedin_url && (
                                            <a href={selectedDrawerCompany.linkedin_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-blue-600">
                                                <Linkedin className="h-4 w-4" />
                                            </a>
                                        )}
                                        {selectedDrawerCompany.twitter_url && (
                                            <a href={selectedDrawerCompany.twitter_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-sky-500">
                                                <Twitter className="h-4 w-4" />
                                            </a>
                                        )}
                                    </div>
                                    <Button
                                        size="sm"
                                        className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5"
                                        onClick={() => handleEnrichCompany(selectedDrawerCompany)}
                                        disabled={isEnriching}
                                    >
                                        <Sparkles className="h-3.5 w-3.5" /> Enrich Profile (1 Credit)
                                    </Button>
                                </div>
                            </SheetHeader>

                            {/* Metrics Grid */}
                            <div className="grid grid-cols-3 gap-3 py-4 border-b text-center">
                                <div className="p-2 bg-muted/40 rounded-lg">
                                    <div className="text-[10px] text-muted-foreground uppercase font-bold">Employees</div>
                                    <div className="text-sm font-bold text-foreground mt-0.5">{selectedDrawerCompany.employee_count.toLocaleString()}</div>
                                </div>
                                <div className="p-2 bg-muted/40 rounded-lg">
                                    <div className="text-[10px] text-muted-foreground uppercase font-bold">Annual Revenue</div>
                                    <div className="text-sm font-bold text-foreground mt-0.5">{selectedDrawerCompany.inferred_revenue}</div>
                                </div>
                                <div className="p-2 bg-muted/40 rounded-lg">
                                    <div className="text-[10px] text-muted-foreground uppercase font-bold">Founded</div>
                                    <div className="text-sm font-bold text-foreground mt-0.5">{selectedDrawerCompany.founded}</div>
                                </div>
                            </div>

                            {/* Summary / Bio */}
                            <div className="py-4 border-b space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">About Company</h4>
                                <p className="text-xs leading-relaxed text-foreground">{selectedDrawerCompany.summary}</p>
                            </div>

                            {/* Tech Stack */}
                            <div className="py-4 border-b space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Technologies Used</h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedDrawerCompany.tech_stack.map(tech => (
                                        <Badge key={tech} variant="secondary" className="text-xs px-2 py-0.5 font-medium flex items-center gap-1">
                                            <Cpu className="h-3 w-3 text-primary" /> {tech}
                                        </Badge>
                                    ))}
                                </div>
                            </div>

                            {/* Funding Details */}
                            <div className="py-4 space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Funding & Financials</h4>
                                <div className="flex items-center justify-between text-xs p-3 bg-muted/30 rounded-lg">
                                    <div>
                                        <span className="text-muted-foreground">Total Raised: </span>
                                        <span className="font-bold text-foreground">{selectedDrawerCompany.total_funding_raised}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Stage: </span>
                                        <Badge variant="outline" className="font-semibold">{selectedDrawerCompany.latest_funding_stage}</Badge>
                                    </div>
                                </div>
                            </div>
                        </SheetContent>
                    )}
                </Sheet>
            </div>
        </TooltipProvider>
    )
}
