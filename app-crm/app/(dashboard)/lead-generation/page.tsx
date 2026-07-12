"use client"

import { useState, useMemo } from "react"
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
    Info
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
}

const initialMockCompanies: CompanyProfile[] = [
    {
        id: "comp_google",
        name: "google",
        display_name: "Google",
        logo_color: "bg-red-500 text-white",
        logo_letter: "G",
        size: "10,000+",
        employee_count: 188000,
        founded: 1998,
        industry: "Internet & Technology",
        location: { locality: "Mountain View", region: "California", country: "United States" },
        website: "google.com",
        linkedin_url: "linkedin.com/company/google",
        twitter_url: "twitter.com/google",
        facebook_url: "facebook.com/google",
        headline: "Organizing the world's information and making it universally accessible",
        type: "public",
        inferred_revenue: "$307B",
        growth_rate_12m: "12%"
    },
    {
        id: "comp_amazon",
        name: "amazon",
        display_name: "Amazon",
        logo_color: "bg-amber-500 text-black",
        logo_letter: "A",
        size: "10,000+",
        employee_count: 1576000,
        founded: 1994,
        industry: "E-Commerce & Cloud",
        location: { locality: "Seattle", region: "Washington", country: "United States" },
        website: "amazon.com",
        linkedin_url: "linkedin.com/company/amazon",
        twitter_url: "twitter.com/amazon",
        facebook_url: "facebook.com/amazon",
        headline: "Earth's most customer-centric company, retailer, and cloud provider",
        type: "public",
        inferred_revenue: "$574B",
        growth_rate_12m: "8%"
    },
    {
        id: "comp_linkedin",
        name: "linkedin",
        display_name: "LinkedIn",
        logo_color: "bg-blue-600 text-white",
        logo_letter: "in",
        size: "10,000+",
        employee_count: 21000,
        founded: 2002,
        industry: "Professional Networks",
        location: { locality: "Sunnyvale", region: "California", country: "United States" },
        website: "linkedin.com",
        linkedin_url: "linkedin.com/company/linkedin",
        twitter_url: "twitter.com/linkedin",
        facebook_url: "facebook.com/linkedin",
        headline: "Connecting the world's professionals to make them more productive",
        type: "public",
        inferred_revenue: "$15B",
        growth_rate_12m: "14%"
    },
    {
        id: "comp_microsoft",
        name: "microsoft",
        display_name: "Microsoft",
        logo_color: "bg-teal-600 text-white",
        logo_letter: "M",
        size: "10,000+",
        employee_count: 228000,
        founded: 1975,
        industry: "Software Development",
        location: { locality: "Redmond", region: "Washington", country: "United States" },
        website: "microsoft.com",
        linkedin_url: "linkedin.com/company/microsoft",
        twitter_url: "twitter.com/microsoft",
        facebook_url: "facebook.com/microsoft",
        headline: "Empowering every person and organization on the planet to achieve more",
        type: "public",
        inferred_revenue: "$227B",
        growth_rate_12m: "18%"
    },
    {
        id: "comp_ted",
        name: "ted conferences",
        display_name: "TED Conferences",
        logo_color: "bg-rose-600 text-white",
        logo_letter: "T",
        size: "51-200",
        employee_count: 16000,
        founded: 1984,
        industry: "Media & Conferences",
        location: { locality: "New York", region: "New York", country: "United States" },
        website: "ted.com",
        linkedin_url: "linkedin.com/company/ted-conferences",
        twitter_url: "twitter.com/tedtalks",
        facebook_url: "facebook.com/TED",
        headline: "Ideas Worth Spreading",
        type: "nonprofit",
        inferred_revenue: "$95M",
        growth_rate_12m: "5%"
    },
    {
        id: "comp_deloitte",
        name: "deloitte",
        display_name: "Deloitte",
        logo_color: "bg-lime-600 text-white",
        logo_letter: "D",
        size: "10,000+",
        employee_count: 465000,
        founded: 1845,
        industry: "Management Consulting",
        location: { locality: "London", region: "London", country: "United Kingdom" },
        website: "deloitte.com",
        linkedin_url: "linkedin.com/company/deloitte",
        twitter_url: "twitter.com/deloitte",
        facebook_url: "facebook.com/deloitte",
        headline: "Making an impact that matters through audit, consulting, tax and advisory",
        type: "partnership",
        inferred_revenue: "$64B",
        growth_rate_12m: "10%"
    },
    {
        id: "comp_meta",
        name: "meta platforms",
        display_name: "Meta Platforms",
        logo_color: "bg-blue-600 text-white",
        logo_letter: "M",
        size: "10,000+",
        employee_count: 228000,
        founded: 1975,
        industry: "Software Development",
        location: { locality: "Redmond", region: "Washington", country: "United States" },
        website: "meta.com",
        linkedin_url: "linkedin.com/company/meta",
        twitter_url: "twitter.com/meta",
        facebook_url: "facebook.com/meta",
        headline: "Empowering every person and organization on the planet to achieve more",
        type: "public",
        inferred_revenue: "$227B",
        growth_rate_12m: "18%"
    },
    {
        id: "comp_walmart",
        name: "walmart",
        display_name: "Walmart",
        logo_color: "bg-blue-600 text-white",
        logo_letter: "W",
        size: "10,000+",
        employee_count: 228000,
        founded: 1975,
        industry: "Retail",
        location: { locality: "Redmond", region: "Washington", country: "United States" },
        website: "walmart.com",
        linkedin_url: "linkedin.com/company/walmart",
        twitter_url: "twitter.com/walmart",
        facebook_url: "facebook.com/walmart",
        headline: "Empowering every person and organization on the planet to achieve more",
        type: "public",
        inferred_revenue: "$227B",
        growth_rate_12m: "18%"
    },
    {
        id: "comp_walmart",
        name: "walmart",
        display_name: "Walmart",
        logo_color: "bg-blue-600 text-white",
        logo_letter: "W",
        size: "10,000+",
        employee_count: 228000,
        founded: 1975,
        industry: "Retail",
        location: { locality: "Redmond", region: "Washington", country: "United States" },
        website: "walmart.com",
        linkedin_url: "linkedin.com/company/walmart",
        twitter_url: "twitter.com/walmart",
        facebook_url: "facebook.com/walmart",
        headline: "Empowering every person and organization on the planet to achieve more",
        type: "public",
        inferred_revenue: "$227B",
        growth_rate_12m: "18%"
    },
    {
        id: "comp_walmart",
        name: "walmart",
        display_name: "Walmart",
        logo_color: "bg-blue-600 text-white",
        logo_letter: "W",
        size: "10,000+",
        employee_count: 228000,
        founded: 1975,
        industry: "Retail",
        location: { locality: "Redmond", region: "Washington", country: "United States" },
        website: "walmart.com",
        linkedin_url: "linkedin.com/company/walmart",
        twitter_url: "twitter.com/walmart",
        facebook_url: "facebook.com/walmart",
        headline: "Empowering every person and organization on the planet to achieve more",
        type: "public",
        inferred_revenue: "$227B",
        growth_rate_12m: "18%"
    },
    {
        id: "comp_walmart",
        name: "walmart",
        display_name: "Walmart",
        logo_color: "bg-blue-600 text-white",
        logo_letter: "W",
        size: "10,000+",
        employee_count: 228000,
        founded: 1975,
        industry: "Retail",
        location: { locality: "Redmond", region: "Washington", country: "United States" },
        website: "walmart.com",
        linkedin_url: "linkedin.com/company/walmart",
        twitter_url: "twitter.com/walmart",
        facebook_url: "facebook.com/walmart",
        headline: "Empowering every person and organization on the planet to achieve more",
        type: "public",
        inferred_revenue: "$227B",
        growth_rate_12m: "18%"
    }
]

export default function LeadGenerationPage() {
    const { data: users = [] } = useUsers()
    const importLeadsMutation = useImportLeads()

    const [showFilters, setShowFilters] = useState(true)
    const [activeTab, setActiveTab] = useState<"total" | "net_new" | "saved">("total")
    const [pageSize, setPageSize] = useState<number>(100)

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
        try {
            const response = await apiClient.post<any>('/companies/search', { sql: compiledSQL, size: pageSize })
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
                            country: c.location?.country || ""
                        },
                        website: c.website || "",
                        linkedin_url: c.linkedin_url || "",
                        twitter_url: c.twitter_url || "",
                        facebook_url: c.facebook_url || "",
                        headline: c.headline || "",
                        type: c.type || "private",
                        inferred_revenue: c.inferred_revenue || "Unknown",
                        growth_rate_12m: c.employee_growth_rate_12m || "0%"
                    }
                })
                setCompanies(mappedCompanies)
                toast.success(`Search completed. Found ${response.total || mappedCompanies.length} companies.`)
            } else {
                toast.error("Failed to retrieve matching companies")
            }
        } catch (error: any) {
            toast.error(error.message || "An error occurred while connecting to the search service")
        } finally {
            setIsSearching(false)
        }
    }

    // Import Leads logic
    const handleBulkImport = () => {
        if (selectedCompanyIds.length === 0) {
            toast.error("Please select at least one company to import")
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

    return (
        <div className="flex flex-col h-[calc(100vh-48px)] bg-background text-foreground overflow-hidden">
            {/* Top Header */}
            <div className="flex items-center justify-between px-6 pt-2.5 bg-card/60 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold tracking-tight text-foreground">Find companies</span>
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold px-2 py-0.5 rounded-full text-[10px] uppercase">
                        Company Search
                    </Badge>
                </div>

                <div className="flex items-center gap-3">
                    <div className="text-xs text-muted-foreground mr-2 font-medium flex items-center gap-1">
                        <Database className="h-3.5 w-3.5 text-primary" /> <strong>75 credits</strong> remaining
                    </div>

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

                    <Button
                        className="h-6 rounded-xs text-xs font-bold bg-primary hover:bg-primary/95 flex items-center gap-1"
                        onClick={handleBulkImport}
                        disabled={selectedCompanyIds.length === 0 || importLeadsMutation.isPending}
                    >
                        {importLeadsMutation.isPending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <Plus className="h-3.5 w-3.5" />
                        )}
                        Import ({selectedCompanyIds.length})
                    </Button>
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
                                        <span>Funding</span>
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
                    <div className="flex-1 overflow-auto space-y-6">

                        <div className="border border-border/80 overflow-hidden bg-card">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-muted/20 border-b text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                        <th className="py-1 px-4 w-12">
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
                                        <th className="py-1 px-0">Name</th>
                                        <th className="py-1 px-4 w-32">Actions</th>
                                        <th className="py-1 px-4 w-36">Links</th>
                                        <th className="py-1 px-4 w-44">Number of employees</th>
                                        <th className="py-1 px-4 w-36">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y text-xs">
                                    {isSearching ? (
                                        <tr>
                                            <td colSpan={6} className="py-16 text-center text-muted-foreground">
                                                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-3" />
                                                Loading matching companies from PDL Sandbox...
                                            </td>
                                        </tr>
                                    ) : companies.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="py-16 text-center text-muted-foreground">
                                                <Building2 className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                                                No matching companies found for these filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        companies.map(company => (
                                            <tr
                                                key={company.id}
                                                className={`hover:bg-muted/30 transition-colors ${selectedCompanyIds.includes(company.id) ? "bg-primary/[0.01]" : ""
                                                    }`}
                                            >
                                                {/* Checkbox */}
                                                <td className="py-3 px-4">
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
                                                <td className="py-3 px-0">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border ${company.logo_color}`}>
                                                            {company.logo_letter}
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-foreground text-sm flex items-center gap-1.5">
                                                                {company.display_name}
                                                                <span className="text-[10px] text-muted-foreground font-normal">
                                                                    ({company.website})
                                                                </span>
                                                            </div>
                                                            <span className="text-[10px] text-muted-foreground font-medium block">
                                                                {company.location.locality}, {company.location.region}, {company.location.country}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Save Action */}
                                                <td className="py-3 px-4">
                                                    {company.isSaved ? (
                                                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none font-semibold px-2 py-0.5 rounded flex items-center gap-1 w-fit">
                                                            <Check className="h-3 w-3" /> Saved
                                                        </Badge>
                                                    ) : (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-7 text-[11px] font-bold border-border/80 text-foreground hover:bg-primary hover:text-primary-foreground flex items-center gap-1"
                                                            onClick={() => handleSaveSingle(company.id)}
                                                        >
                                                            <PlusCircle className="h-3 w-3" /> Save
                                                        </Button>
                                                    )}
                                                </td>

                                                {/* Links */}
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-2 text-muted-foreground/80">
                                                        <a href={`https://${company.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-primary p-1 bg-muted/40 rounded transition-all">
                                                            <LinkIcon className="h-3.5 w-3.5" />
                                                        </a>
                                                        <a href={`https://${company.linkedin_url}`} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 p-1 bg-muted/40 rounded transition-all">
                                                            <Briefcase className="h-3.5 w-3.5" />
                                                        </a>
                                                        <a href={`https://${company.facebook_url}`} target="_blank" rel="noopener noreferrer" className="hover:text-blue-800 p-1 bg-muted/40 rounded transition-all">
                                                            <Facebook className="h-3.5 w-3.5" />
                                                        </a>
                                                        <a href={`https://${company.twitter_url}`} target="_blank" rel="noopener noreferrer" className="hover:text-neutral-900 dark:hover:text-white p-1 bg-muted/40 rounded transition-all">
                                                            <Twitter className="h-3.5 w-3.5" />
                                                        </a>
                                                    </div>
                                                </td>

                                                {/* Employee Count */}
                                                <td className="py-3 px-4">
                                                    <Badge variant="outline" className="font-bold border-border/60 text-muted-foreground px-2 py-0.5 rounded bg-muted/10">
                                                        {company.employee_count.toLocaleString()}
                                                    </Badge>
                                                </td>

                                                {/* Status */}
                                                <td className="py-3 px-4 text-muted-foreground font-semibold flex items-center gap-1.5">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                                    Ready to run
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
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
            </div>
        </div>
    )
}
