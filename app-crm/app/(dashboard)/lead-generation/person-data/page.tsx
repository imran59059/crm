"use client"

import { useState, useMemo } from "react"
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
    GraduationCap,
    Clock,
    ArrowUpRight,
    Globe,
    Copy,
    Building
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "sonner"
import { useUsers } from "@/hooks/queries/use-users"
import { useImportLeads } from "@/hooks/queries/use-leads"
import { apiClient } from "@/lib/api/client"

interface PersonProfile {
    id: string
    full_name: string
    first_name: string
    last_name: string
    job_title: string
    job_company_name: string
    industry: string
    location_name: string
    location: {
        locality: string
        region: string
        country: string
        continent?: string
    }
    work_email: string
    personal_emails: string[]
    mobile_phone: string
    linkedin_url: string
    facebook_url: string
    twitter_url: string
    github_url: string
    skills: string[]
    experience: any[]
    education: any[]
    isSaved?: boolean
    avatar_color?: string
    avatar_letter?: string
}

const initialMockPeople: PersonProfile[] = []

export default function PersonDataPage() {
    const router = useRouter()
    const { data: users = [] } = useUsers()
    const importLeadsMutation = useImportLeads()

    const [showFilters, setShowFilters] = useState(true)
    const [activeTab, setActiveTab] = useState<"total" | "net_new" | "saved">("total")
    const [pageSize, setPageSize] = useState<number>(10)
    const [isScrolled, setIsScrolled] = useState(false)

    // 1. Person Identity
    const [firstName, setFirstName] = useState("")
    const [lastName, setLastName] = useState("")
    const [jobTitle, setJobTitle] = useState("")

    // 2. Location
    const [locality, setLocality] = useState("")
    const [region, setRegion] = useState("")
    const [country, setCountry] = useState("")
    const [continent, setContinent] = useState("")

    // 3. Current Company
    const [companyName, setCompanyName] = useState("")
    const [companySize, setCompanySize] = useState("")
    const [industry, setIndustry] = useState("")

    // 4. Contact Info
    const [hasWorkEmail, setHasWorkEmail] = useState(false)
    const [hasPersonalEmail, setHasPersonalEmail] = useState(false)
    const [hasMobilePhone, setHasMobilePhone] = useState(false)

    // 5. Social & Attributes
    const [linkedinUrl, setLinkedinUrl] = useState("")
    const [skills, setSkills] = useState<string[]>([])
    const [skillInput, setSkillInput] = useState("")
    const [interests, setInterests] = useState<string[]>([])
    const [interestInput, setInterestInput] = useState("")

    // Person Search action states
    const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([])
    const [leadOwnerId, setLeadOwnerId] = useState("")
    const [leadSource, setLeadSource] = useState("PDL Person Search")
    const [people, setPeople] = useState<PersonProfile[]>(initialMockPeople)
    const [isSearching, setIsSearching] = useState(false)
    const [totalCount, setTotalCount] = useState<number>(0)
    const [selectedDrawerPerson, setSelectedDrawerPerson] = useState<PersonProfile | null>(null)
    const [enrichingIds, setEnrichingIds] = useState<Set<string>>(new Set())

    // Confirmation dialog state
    const [confirmEnrichPerson, setConfirmEnrichPerson] = useState<any | null>(null)

    const handleEnrich = (person: any) => {
        setConfirmEnrichPerson(person)
    }

    const executeEnrich = async (person: any) => {
        setConfirmEnrichPerson(null)

        if (!person.linkedin_url) {
            toast.error("LinkedIn URL is required to enrich");
            return;
        }

        setEnrichingIds(prev => new Set(prev).add(person.id));

        try {
            const data = await apiClient.post<any>("/person/enrich", {
                profile: person.linkedin_url,
                first_name: person.first_name,
                last_name: person.last_name,
                company: person.job_company_name,
                location: [person.location?.locality, person.location?.region, person.location?.country].filter(Boolean).join(", ") || person.location_name || undefined,
                min_likelihood: 6,
                data_include: "work_email,mobile_phone",
                service_name: "ENRICH_FULL" // Costs 10 credits by default in seed, or whatever the backend uses
            });

            if (data && data.success && data.data) {
                const workEmail = data.data.work_email;
                const personalEmailObj = data.data.personal_emails;
                const personalEmail = Array.isArray(personalEmailObj) ? personalEmailObj[0] : personalEmailObj;
                const bestEmail = workEmail || personalEmail || null;
                const mobile = data.data.mobile_phone || null;

                setPeople(prevPeople => prevPeople.map(p => {
                    if (p.id === person.id) {
                        return {
                            ...p,
                            work_email: bestEmail || p.work_email,
                            mobile_phone: mobile || p.mobile_phone,
                        };
                    }
                    return p;
                }));

                // Update selectedDrawerPerson too if they are currently viewing it
                setSelectedDrawerPerson(prev => {
                    if (prev && prev.id === person.id) {
                        return {
                            ...prev,
                            work_email: bestEmail || prev.work_email,
                            mobile_phone: mobile || prev.mobile_phone,
                        };
                    }
                    return prev;
                });

                // Since true/false can be returned by Match API, check if it's string
                if (typeof bestEmail === 'string' || typeof mobile === 'string') {
                    toast.success(`Successfully enriched ${person.first_name}`);
                    window.dispatchEvent(new Event('credit-balance-updated')); // Instantly update header balance
                } else if (bestEmail === true || mobile === true) {
                    toast.info(`There was a temporary issue retrieving data for ${person.first_name}. Please try again.`);
                    window.dispatchEvent(new Event('credit-balance-updated')); // Deducted because data exists
                } else {
                    // toast.info(`No contact info found for ${person.first_name}`);
                    window.dispatchEvent(new Event('credit-balance-updated')); // Just in case of refund
                }
            } else {
                toast.error(data?.message || "Failed to enrich person");
                window.dispatchEvent(new Event('credit-balance-updated'));
            }
        } catch (error: any) {
            console.error("Enrichment failed:", error);
            toast.error(error?.message || "Failed to connect to enrichment service");
            window.dispatchEvent(new Event('credit-balance-updated')); // Update balance in case of refund
        } finally {
            setEnrichingIds(prev => {
                const next = new Set(prev);
                next.delete(person.id);
                return next;
            });
        }
    }

    // Active filters count calculation
    const activeFiltersCount = useMemo(() => {
        let count = 0
        if (firstName) count++
        if (lastName) count++
        if (jobTitle) count++
        if (locality) count++
        if (region) count++
        if (country) count++
        if (continent) count++
        if (companyName) count++
        if (companySize) count++
        if (industry) count++
        if (hasWorkEmail) count++
        if (hasPersonalEmail) count++
        if (hasMobilePhone) count++
        if (linkedinUrl) count++
        count += skills.length
        count += interests.length
        return count
    }, [
        firstName, lastName, jobTitle, locality, region, country, continent,
        companyName, companySize, industry, hasWorkEmail, hasPersonalEmail, hasMobilePhone,
        linkedinUrl, skills, interests
    ])

    // Clear all filters handler
    const handleClearFilters = () => {
        setFirstName("")
        setLastName("")
        setJobTitle("")
        setLocality("")
        setRegion("")
        setCountry("")
        setContinent("")
        setCompanyName("")
        setCompanySize("")
        setIndustry("")
        setHasWorkEmail(false)
        setHasPersonalEmail(false)
        setHasMobilePhone(false)
        setLinkedinUrl("")
        setSkills([])
        setInterests([])
        toast.info("All target search filters cleared")
    }

    // Simulated PDL Search Execution
    const triggerSearch = async () => {
        setIsSearching(true)
        try {
            const response = await apiClient.post<any>('/person/search', { sql: compiledSQL, size: pageSize })
            if (response.success && response.data) {
                const mappedPeople: PersonProfile[] = response.data.map((p: any) => {
                    const firstLetter = (p.first_name || "U").charAt(0).toUpperCase()
                    const colors = [
                        "bg-red-500 text-white", "bg-amber-500 text-black", "bg-blue-600 text-white",
                        "bg-teal-600 text-white", "bg-rose-600 text-white", "bg-lime-600 text-white",
                    ]
                    const randomColor = colors[Math.floor(Math.random() * colors.length)]

                    return {
                        id: p.id || Math.random().toString(),
                        full_name: p.full_name || `${p.first_name} ${p.last_name}`,
                        first_name: p.first_name || "",
                        last_name: p.last_name || "",
                        job_title: p.job_title || "",
                        job_company_name: p.job_company_name || "",
                        industry: p.industry || "",
                        location_name: p.location_name || "",
                        location: {
                            locality: p.location_locality || "",
                            region: p.location_region || "",
                            country: p.location_country || "",
                        },
                        work_email: p.work_email || "",
                        personal_emails: p.personal_emails || [],
                        mobile_phone: p.mobile_phone || "",
                        linkedin_url: p.linkedin_url || "",
                        facebook_url: p.facebook_url || "",
                        twitter_url: p.twitter_url || "",
                        github_url: p.github_url || "",
                        skills: p.skills || [],
                        experience: p.experience || [],
                        education: p.education || [],
                        avatar_color: randomColor,
                        avatar_letter: firstLetter
                    }
                })
                setPeople(mappedPeople)
                setTotalCount(response.total || mappedPeople.length)
                toast.success(`Search completed. Found ${response.total || mappedPeople.length} people.`)
            } else {
                toast.error("Failed to retrieve matching people")
            }
        } catch (error: any) {
            toast.error(error.message || "An error occurred while connecting to the search service")
        } finally {
            setIsSearching(false)
        }
    }

    // Import Leads logic
    const handleBulkImport = () => {
        if (selectedPersonIds.length === 0) {
            toast.error("Please select at least one person to import")
            return
        }

        const selectedList = people.filter(p => selectedPersonIds.includes(p.id))

        const leadsToImport = selectedList.map(p => {
            return {
                first_name: p.first_name,
                last_name: p.last_name,
                email: p.work_email || p.personal_emails[0] || "",
                company_name: p.job_company_name,
                job_title: p.job_title,
                industry: p.industry,
                country: p.location.country,
                website: "",
                source: leadSource,
                owner_id: leadOwnerId || undefined
            }
        })

        importLeadsMutation.mutate(leadsToImport, {
            onSuccess: () => {
                setPeople(prev => prev.map(p =>
                    selectedPersonIds.includes(p.id) ? { ...p, isSaved: true } : p
                ))
                setSelectedPersonIds([])
            }
        })
    }

    const handleSaveSingle = (personId: string) => {
        const p = people.find(p => p.id === personId)
        if (!p) return

        const lead = {
            first_name: p.first_name,
            last_name: p.last_name,
            email: p.work_email || p.personal_emails[0] || "",
            company_name: p.job_company_name,
            job_title: p.job_title,
            industry: p.industry,
            country: p.location.country,
            website: "",
            source: leadSource,
            owner_id: leadOwnerId || undefined
        }

        importLeadsMutation.mutate([lead], {
            onSuccess: () => {
                setPeople(prev => prev.map(p =>
                    p.id === personId ? { ...p, isSaved: true } : p
                ))
            }
        })
    }

    // SQL Query representation builder
    const compiledSQL = useMemo(() => {
        const conditions: string[] = []
        if (firstName) conditions.push(`first_name LIKE '%${firstName}%'`)
        if (lastName) conditions.push(`last_name LIKE '%${lastName}%'`)
        if (jobTitle) conditions.push(`job_title LIKE '%${jobTitle}%'`)
        if (locality) conditions.push(`location_locality = '${locality}'`)
        if (region) conditions.push(`location_region = '${region}'`)
        if (country) conditions.push(`location_country = '${country}'`)
        if (companyName) conditions.push(`job_company_name LIKE '%${companyName}%'`)
        if (industry) conditions.push(`industry = '${industry}'`)
        if (hasWorkEmail) conditions.push(`work_email IS NOT NULL`)
        if (hasPersonalEmail) conditions.push(`personal_emails IS NOT NULL`)
        if (hasMobilePhone) conditions.push(`mobile_phone IS NOT NULL`)

        return `SELECT * FROM person${conditions.length > 0 ? ` WHERE ${conditions.join(" AND ")};` : ";"}`
    }, [firstName, lastName, jobTitle, locality, region, country, companyName, industry, hasWorkEmail, hasPersonalEmail, hasMobilePhone])


    return (
        <div className="flex flex-col h-[calc(100vh-48px)] bg-background text-foreground overflow-hidden">
            {/* Top Header */}
            <div className="flex items-center justify-between px-6 pt-2.5 bg-card/60 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                    <Tabs value="people" onValueChange={(v) => { if (v === 'companies') router.push('/lead-generation/company-data'); }}>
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
                                disabled={selectedPersonIds.length === 0 || importLeadsMutation.isPending}
                            >
                                {importLeadsMutation.isPending ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                    <Database className="h-3.5 w-3.5" />
                                )}
                                Export ({selectedPersonIds.length})
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="flex items-center gap-1.5 border border-primary/20 bg-background text-foreground shadow-lg">
                            <Database className="h-3.5 w-3.5 text-primary" />
                            <p>Exporting costs <strong>1 credit</strong> per person.</p>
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
                            placeholder="Search people..."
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
                                            {Intl.NumberFormat('en-US', { notation: "compact", maximumFractionDigits: 1 }).format(totalCount)}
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
                                            {Intl.NumberFormat('en-US', { notation: "compact", maximumFractionDigits: 1 }).format(totalCount)}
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
                                            {people.filter(p => p.isSaved).length}
                                        </span>
                                    </button>
                                </div>
                            </div>
                            <Accordion type="multiple" defaultValue={["identity", "location"]} className="w-full">
                                {/* 1. Person Identity */}
                                <AccordionItem value="identity" className="border-b px-4 py-0.5">
                                    <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                        <span>Person Identity</span>
                                    </AccordionTrigger>
                                    <AccordionContent className="pb-3 space-y-3">
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">First Name</Label>
                                            <Input placeholder="e.g. John" className="h-8 text-xs bg-background" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Last Name</Label>
                                            <Input placeholder="e.g. Doe" className="h-8 text-xs bg-background" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Job Title</Label>
                                            <Input placeholder="e.g. Software Engineer" className="h-8 text-xs bg-background" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                {/* 2. Location */}
                                <AccordionItem value="location" className="border-b px-4 py-0.5">
                                    <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                        <span>Location</span>
                                    </AccordionTrigger>
                                    <AccordionContent className="pb-3 space-y-3">
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Locality / City</Label>
                                            <Input placeholder="e.g. Austin" className="h-8 text-xs bg-background" value={locality} onChange={(e) => setLocality(e.target.value)} />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Region / State</Label>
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
                                    </AccordionContent>
                                </AccordionItem>

                                {/* 3. Current Company */}
                                <AccordionItem value="company" className="border-b px-4 py-0.5">
                                    <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                        <span>Current Company</span>
                                    </AccordionTrigger>
                                    <AccordionContent className="pb-3 space-y-3">
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Company Name</Label>
                                            <Input placeholder="e.g. Google" className="h-8 text-xs bg-background" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Industry</Label>
                                            <Input placeholder="e.g. software development" className="h-8 text-xs bg-background" value={industry} onChange={(e) => setIndustry(e.target.value)} />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Company Size</Label>
                                            <Input placeholder="e.g. 1000-5000" className="h-8 text-xs bg-background" value={companySize} onChange={(e) => setCompanySize(e.target.value)} />
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                {/* 4. Contact Info */}
                                <AccordionItem value="contact" className="border-b px-4 py-0.5">
                                    <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                        <span>Contact Requirements</span>
                                    </AccordionTrigger>
                                    <AccordionContent className="pb-3 space-y-3">
                                        <div className="flex items-center space-x-2">
                                            <Checkbox id="work_email" checked={hasWorkEmail} onCheckedChange={(c) => setHasWorkEmail(c as boolean)} />
                                            <label htmlFor="work_email" className="text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Has Work Email</label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox id="personal_email" checked={hasPersonalEmail} onCheckedChange={(c) => setHasPersonalEmail(c as boolean)} />
                                            <label htmlFor="personal_email" className="text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Has Personal Email</label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox id="mobile_phone" checked={hasMobilePhone} onCheckedChange={(c) => setHasMobilePhone(c as boolean)} />
                                            <label htmlFor="mobile_phone" className="text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Has Mobile Phone</label>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                {/* 5. Social & Attributes */}
                                <AccordionItem value="social" className="border-b px-4 py-0.5">
                                    <AccordionTrigger className="text-xs font-bold hover:no-underline py-3 text-muted-foreground uppercase tracking-wider flex justify-between">
                                        <span>Social & Attributes</span>
                                    </AccordionTrigger>
                                    <AccordionContent className="pb-3 space-y-3">
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">LinkedIn URL</Label>
                                            <Input placeholder="linkedin.com/in/..." className="h-8 text-xs bg-background" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Skills</Label>
                                            <form onSubmit={(e) => {
                                                e.preventDefault()
                                                if (skillInput.trim() && !skills.includes(skillInput.trim())) {
                                                    setSkills(p => [...p, skillInput.trim()])
                                                    setSkillInput("")
                                                }
                                            }} className="flex gap-1">
                                                <Input placeholder="e.g. React" className="h-8 text-xs bg-background" value={skillInput} onChange={(e) => setSkillInput(e.target.value)} />
                                                <Button type="submit" size="sm" variant="secondary" className="h-8 shrink-0">Add</Button>
                                            </form>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {skills.map(skill => (
                                                    <Badge key={skill} variant="outline" className="text-[9px] px-1.5 py-0.5 flex items-center gap-1">
                                                        {skill}
                                                        <button type="button" onClick={() => setSkills(p => p.filter(s => s !== skill))}>?</button>
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[10px] font-medium text-muted-foreground">Interests</Label>
                                            <form onSubmit={(e) => {
                                                e.preventDefault()
                                                if (interestInput.trim() && !interests.includes(interestInput.trim())) {
                                                    setInterests(p => [...p, interestInput.trim()])
                                                    setInterestInput("")
                                                }
                                            }} className="flex gap-1">
                                                <Input placeholder="e.g. Machine Learning" className="h-8 text-xs bg-background" value={interestInput} onChange={(e) => setInterestInput(e.target.value)} />
                                                <Button type="submit" size="sm" variant="secondary" className="h-8 shrink-0">Add</Button>
                                            </form>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {interests.map(interest => (
                                                    <Badge key={interest} variant="outline" className="text-[9px] px-1.5 py-0.5 flex items-center gap-1">
                                                        {interest}
                                                        <button type="button" onClick={() => setInterests(p => p.filter(i => i !== interest))}>?</button>
                                                    </Badge>
                                                ))}
                                            </div>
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
                                <p className="text-muted-foreground font-medium">Loading matching people from PDL...</p>
                            </div>
                        ) : people.length === 0 ? (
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
                                    <table className="min-w-[1900px] text-left border-collapse table-fixed">
                                        <thead>
                                            <tr className="bg-muted/20 border-b text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                                <th className="py-2.5 px-4 w-12 text-center sticky left-0 bg-background dark:bg-card z-20">
                                                    <Checkbox
                                                        className="border border-slate-300"
                                                        checked={selectedPersonIds.length === people.length && people.length > 0}
                                                        onCheckedChange={(c) => setSelectedPersonIds(c ? people.map(p => p.id) : [])}
                                                    />
                                                </th>
                                                <th className="py-2.5 px-4 w-64 sticky left-12 bg-background dark:bg-card z-40 border-r border-border/80">Full Name</th>
                                                <th className="py-2.5 px-4 w-60">Company Context</th>
                                                <th className="py-2.5 px-4 w-48">Location</th>
                                                <th className="py-2.5 px-4 w-56 text-center">Enrich</th>
                                                <th className="py-2.5 px-4 w-64">Skills</th>
                                                <th className="py-2.5 px-4 w-60">Experience (Latest)</th>
                                                <th className="py-2.5 px-4 w-60">Education (Latest)</th>
                                                <th className="py-2.5 px-4 w-32">Links</th>
                                                <th className="py-2.5 px-4 w-28 text-center">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y text-xs">
                                            {people.map((p) => (
                                                <tr key={p.id} className={selectedPersonIds.includes(p.id) ? "hover:bg-muted/30 transition-colors bg-primary/5 group" : "hover:bg-muted/30 transition-colors group"}>
                                                    {/* 1. Checkbox */}
                                                    <td className="py-3 px-4 text-center sticky left-0 bg-background dark:bg-card group-hover:bg-muted z-10">
                                                        <Checkbox
                                                            className="border border-slate-300"
                                                            checked={selectedPersonIds.includes(p.id)}
                                                            onCheckedChange={(c) => {
                                                                if (c) setSelectedPersonIds(prev => [...prev, p.id])
                                                                else setSelectedPersonIds(prev => prev.filter(id => id !== p.id))
                                                            }}
                                                        />
                                                    </td>

                                                    {/* 2. Full Name (Sticky) */}
                                                    <td
                                                        className="py-3 px-4 sticky left-12 bg-background dark:bg-card group-hover:bg-muted z-20 border-r border-border/80 cursor-pointer"
                                                        onClick={() => setSelectedDrawerPerson(p)}
                                                    >
                                                        <div className="flex items-center gap-3 max-w-50">
                                                            <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border ${p.avatar_color || "bg-primary text-white"}`}>
                                                                {p.avatar_letter || p.first_name?.charAt(0) || "U"}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="font-bold text-foreground text-sm flex items-center gap-1.5 overflow-hidden">
                                                                    <span className="truncate hover:underline hover:text-primary transition-colors block" title={p.full_name}>{p.full_name}</span>
                                                                    {p.isSaved && <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4 bg-primary/10 text-primary border-primary/20 shrink-0">Saved</Badge>}
                                                                </div>
                                                                <span className="text-[10px] text-muted-foreground font-medium block truncate" title={p.job_title || "No Title"}>
                                                                    {p.job_title || "No Title"}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* 3. Company Context */}
                                                    <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                        <div className="text-foreground font-medium text-[11px] truncate" title={p.job_company_name}>
                                                            {p.job_company_name || "Unknown Company"}
                                                        </div>
                                                        <div className="text-muted-foreground text-[10px] truncate flex items-center gap-1" title={p.industry}>
                                                            <span className="truncate">{p.industry || "Unknown Industry"}</span>
                                                        </div>
                                                    </td>

                                                    {/* 4. Location */}
                                                    <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                        <div className="font-semibold text-foreground truncate" title={p.location_name}>
                                                            {p.location?.locality || p.location_name?.split(',')[0] || "Unknown"}
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                                                            <span>{p.location?.country || p.location_name?.split(',').pop()?.trim() || ""}</span>
                                                        </div>
                                                    </td>

                                                    {/* 5. Contact Info / Enrich */}
                                                    <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                        {(typeof p.work_email === 'string' && p.work_email) || (typeof p.mobile_phone === 'string' && p.mobile_phone) ? (
                                                            <div className="flex items-center justify-center gap-2">
                                                                {typeof p.work_email === 'string' && p.work_email ? (
                                                                    <div title={p.work_email} className="h-7 w-7 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center border border-emerald-500/20">
                                                                        <Mail className="h-3.5 w-3.5" />
                                                                    </div>
                                                                ) : (
                                                                    <div title="No Email" className="h-7 w-7 rounded-full bg-muted text-muted-foreground/50 flex items-center justify-center">
                                                                        <Mail className="h-3.5 w-3.5 opacity-50" />
                                                                    </div>
                                                                )}
                                                                {typeof p.mobile_phone === 'string' && p.mobile_phone ? (
                                                                    <div title={p.mobile_phone} className="h-7 w-7 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center border border-blue-500/20">
                                                                        <Phone className="h-3.5 w-3.5" />
                                                                    </div>
                                                                ) : (
                                                                    <div title="No Phone" className="h-7 w-7 rounded-full bg-muted text-muted-foreground/50 flex items-center justify-center">
                                                                        <Phone className="h-3.5 w-3.5 opacity-50" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <Button 
                                                                            variant="secondary" 
                                                                            size="sm" 
                                                                            className="text-[10px] font-semibold px-3 rounded-full h-7 bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200" 
                                                                            onClick={() => handleEnrich(p)}
                                                                            disabled={enrichingIds.has(p.id) || !p.linkedin_url}
                                                                        >
                                                                            {enrichingIds.has(p.id) ? (
                                                                                <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Unlocking</>
                                                                            ) : (
                                                                                <><Database className="h-3 w-3 mr-1" /> Unlock</>
                                                                            )}
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent side="top" className="flex items-center gap-1.5 border border-primary/20 bg-background text-foreground shadow-lg">
                                                                        {!p.linkedin_url ? (
                                                                            <p>LinkedIn URL required to enrich</p>
                                                                        ) : (
                                                                            <>
                                                                                <Database className="h-3.5 w-3.5 text-primary" />
                                                                                <p>Unlocking costs <strong>1 credit</strong>.</p>
                                                                            </>
                                                                        )}
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </div>
                                                        )}
                                                    </td>

                                                    {/* 6. Skills */}
                                                    <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                        <div className="flex flex-wrap gap-1" title={p.skills?.join(', ')}>
                                                            {p.skills && p.skills.slice(0, 3).map((skill, i) => (
                                                                <Badge key={i} variant="outline" className="text-[9px] font-normal px-1 py-0 truncate max-w-[80px]">
                                                                    {skill}
                                                                </Badge>
                                                            ))}
                                                            {p.skills && p.skills.length > 3 && (
                                                                <Badge variant="outline" className="text-[9px] font-normal px-1 py-0 bg-muted/50 border-none shrink-0">
                                                                    +{p.skills.length - 3}
                                                                </Badge>
                                                            )}
                                                            {(!p.skills || p.skills.length === 0) && (
                                                                <span className="text-muted-foreground/60 text-[10px]">No skills listed</span>
                                                            )}
                                                        </div>
                                                    </td>

                                                    {/* 7. Experience (Latest) */}
                                                    <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                        {p.experience && p.experience.length > 0 ? (
                                                            <>
                                                                <div className="text-foreground font-medium text-[11px] truncate" title={p.experience[0].title?.name}>
                                                                    {p.experience[0].title?.name || "Unknown Title"}
                                                                </div>
                                                                <div className="text-muted-foreground text-[10px] truncate" title={p.experience[0].company?.name}>
                                                                    {p.experience[0].company?.name || "Unknown Company"}
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <span className="text-muted-foreground/60 text-[10px]">No experience listed</span>
                                                        )}
                                                    </td>

                                                    {/* 8. Education (Latest) */}
                                                    <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                        {p.education && p.education.length > 0 ? (
                                                            <>
                                                                <div className="text-foreground font-medium text-[11px] truncate" title={p.education[0].school?.name}>
                                                                    {p.education[0].school?.name || "Unknown School"}
                                                                </div>
                                                                <div className="text-muted-foreground text-[10px] truncate" title={p.education[0].degrees?.join(', ')}>
                                                                    {p.education[0].degrees?.join(', ') || "No Degree"}
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <span className="text-muted-foreground/60 text-[10px]">No education listed</span>
                                                        )}
                                                    </td>

                                                    {/* 9. Social Links */}
                                                    <td className="py-3 px-4 overflow-hidden border-b border-border/80">
                                                        <div className="flex items-center gap-2">
                                                            {p.linkedin_url && (
                                                                <a href={`https://${p.linkedin_url}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-blue-600 transition-colors">
                                                                    <LinkIcon className="h-4 w-4" />
                                                                </a>
                                                            )}
                                                            {p.twitter_url && (
                                                                <a href={`https://${p.twitter_url}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-sky-500 transition-colors">
                                                                    <Twitter className="h-4 w-4" />
                                                                </a>
                                                            )}
                                                            {p.github_url && (
                                                                <a href={`https://${p.github_url}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
                                                                    <FileCode className="h-4 w-4" />
                                                                </a>
                                                            )}
                                                            {p.facebook_url && (
                                                                <a href={`https://${p.facebook_url}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-blue-800 transition-colors">
                                                                    <Share2 className="h-4 w-4" />
                                                                </a>
                                                            )}
                                                        </div>
                                                    </td>

                                                    {/* 10. Action */}
                                                    <td className="py-3 px-4 text-center border-b border-border/80">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className={`h-7 px-2 text-[10px] font-semibold ${p.isSaved ? "text-primary bg-primary/10 hover:bg-primary/20" : "text-muted-foreground hover:text-primary hover:bg-primary/10"}`}
                                                            // onClick={() => !p.isSaved && handleSaveSingle(p.id)}
                                                            disabled={p.isSaved || importLeadsMutation.isPending}
                                                        >
                                                            {p.isSaved ? (
                                                                <><Check className="h-3 w-3 mr-1" /> Saved</>
                                                            ) : (
                                                                <><PlusCircle className="h-3 w-3 mr-1" /> Save</>
                                                            )}
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))
                                            }
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}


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
                                <span>of 15.4M people</span>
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

                {/* Person Details Drawer */}
                <Sheet open={!!selectedDrawerPerson} onOpenChange={(open) => !open && setSelectedDrawerPerson(null)}>
                    <SheetContent className="w-[90vw] sm:max-w-[1000px] p-0 flex flex-col h-full shadow-2xl bg-slate-50 dark:bg-background/95">
                        {selectedDrawerPerson && (
                            <>
                                <SheetHeader className="px-6 pt-6 pb-4 border-b bg-white dark:bg-card shrink-0">
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                        <div className="flex items-start gap-4">
                                            <div className={`h-16 w-16 rounded-xl flex items-center justify-center text-3xl font-bold shadow-sm border ${selectedDrawerPerson.avatar_color || "bg-primary text-primary-foreground"}`}>
                                                {selectedDrawerPerson.avatar_letter || selectedDrawerPerson.first_name?.charAt(0) || "U"}
                                            </div>
                                            <div>
                                                <SheetTitle className="text-2xl font-bold flex items-center gap-2">
                                                    {selectedDrawerPerson.full_name}
                                                    {selectedDrawerPerson.linkedin_url && (
                                                        <a href={`https://${selectedDrawerPerson.linkedin_url}`} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-700 transition-colors mt-1">
                                                            <Briefcase className="h-4 w-4" />
                                                        </a>
                                                    )}
                                                    {selectedDrawerPerson.github_url && (
                                                        <a href={`https://${selectedDrawerPerson.github_url}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors mt-1">
                                                            <FileCode className="h-4 w-4" />
                                                        </a>
                                                    )}
                                                    {selectedDrawerPerson.twitter_url && (
                                                        <a href={`https://${selectedDrawerPerson.twitter_url}`} target="_blank" rel="noreferrer" className="text-sky-500 hover:text-sky-600 transition-colors mt-1">
                                                            <Twitter className="h-4 w-4" />
                                                        </a>
                                                    )}
                                                </SheetTitle>
                                                <div className="text-muted-foreground font-medium text-sm mt-1">
                                                    {selectedDrawerPerson.job_title} {selectedDrawerPerson.job_company_name ? `at ${selectedDrawerPerson.job_company_name}` : ''}
                                                </div>
                                                <div className="flex items-center gap-3 mt-2 text-xs font-medium text-muted-foreground">
                                                    <div className="flex items-center gap-1">
                                                        <MapPin className="h-3.5 w-3.5" />
                                                        {selectedDrawerPerson.location_name || "Unknown Location"}
                                                    </div>
                                                    {selectedDrawerPerson.industry && (
                                                        <>
                                                            <span className="w-1 h-1 rounded-full bg-border"></span>
                                                            <div className="flex items-center gap-1">
                                                                <Building2 className="h-3.5 w-3.5" />
                                                                {selectedDrawerPerson.industry}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </SheetHeader>

                                <div className="flex-1 overflow-y-auto p-6 flex flex-col md:flex-row gap-8">
                                    {/* Left Sidebar */}
                                    <div className="w-full md:w-[320px] shrink-0 space-y-6">
                                        <Card className="shadow-none border-border/60 bg-white dark:bg-card">
                                            <CardHeader className="p-4 pb-2">
                                                <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-foreground">
                                                    Contact Info
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-4 pt-2 space-y-4">
                                                {selectedDrawerPerson.work_email && (
                                                    <div className="flex flex-col gap-1.5">
                                                        <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                                            <Mail className="h-3 w-3" /> Work Email
                                                        </div>
                                                        <div className="flex items-center gap-2 text-sm font-medium">
                                                            {selectedDrawerPerson.work_email}
                                                            <Button variant="ghost" size="icon" className="h-5 w-5 hover:bg-muted ml-auto" onClick={() => {
                                                                navigator.clipboard.writeText(selectedDrawerPerson.work_email)
                                                                toast.success("Work email copied")
                                                            }}>
                                                                <Copy className="h-3 w-3 text-muted-foreground" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                )}

                                                {selectedDrawerPerson.personal_emails && selectedDrawerPerson.personal_emails.length > 0 && (
                                                    <div className="flex flex-col gap-1.5">
                                                        <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                                            <Mail className="h-3 w-3" /> Personal Emails
                                                        </div>
                                                        {selectedDrawerPerson.personal_emails.map((email, idx) => (
                                                            <div key={idx} className="flex items-center gap-2 text-sm font-medium">
                                                                {email}
                                                                <Button variant="ghost" size="icon" className="h-5 w-5 hover:bg-muted ml-auto" onClick={() => {
                                                                    navigator.clipboard.writeText(email)
                                                                    toast.success("Personal email copied")
                                                                }}>
                                                                    <Copy className="h-3 w-3 text-muted-foreground" />
                                                                </Button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {selectedDrawerPerson.mobile_phone && (
                                                    <div className="flex flex-col gap-1.5">
                                                        <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                                            <Phone className="h-3 w-3" /> Mobile Phone
                                                        </div>
                                                        <div className="flex items-center gap-2 text-sm font-medium">
                                                            {selectedDrawerPerson.mobile_phone}
                                                            <Button variant="ghost" size="icon" className="h-5 w-5 hover:bg-muted ml-auto" onClick={() => {
                                                                navigator.clipboard.writeText(selectedDrawerPerson.mobile_phone)
                                                                toast.success("Phone number copied")
                                                            }}>
                                                                <Copy className="h-3 w-3 text-muted-foreground" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                )}

                                                {!selectedDrawerPerson.work_email && (!selectedDrawerPerson.personal_emails || selectedDrawerPerson.personal_emails.length === 0) && !selectedDrawerPerson.mobile_phone && (
                                                    <div className="text-sm text-muted-foreground">
                                                        No contact information available.
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>

                                        {selectedDrawerPerson.skills && selectedDrawerPerson.skills.length > 0 && (
                                            <div className="bg-white dark:bg-card border border-border/60 rounded-lg p-5">
                                                <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                                                    <Sparkles className="h-3.5 w-3.5" /> Top Skills
                                                </h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {selectedDrawerPerson.skills.map((skill, i) => (
                                                        <Badge key={i} variant="secondary" className="text-xs font-medium bg-muted/50 text-foreground border border-border/50">
                                                            {skill}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right Content Area */}
                                    <div className="flex-1 min-w-0 space-y-8">
                                        {/* Experience Section */}
                                        <div className="bg-white dark:bg-card border border-border/60 rounded-lg p-6">
                                            <h3 className="text-base font-bold text-foreground mb-6 flex items-center gap-2 border-b border-border/50 pb-3">
                                                <Briefcase className="h-4 w-4 text-muted-foreground" /> Experience
                                            </h3>
                                            {selectedDrawerPerson.experience && selectedDrawerPerson.experience.length > 0 ? (
                                                <div className="space-y-6 relative before:absolute before:inset-0 before:ml-6 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                                                    {selectedDrawerPerson.experience.map((exp: any, i: number) => (
                                                        <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                                                            <div className="flex items-center justify-center w-12 h-12 rounded-full border-4 border-white dark:border-card bg-primary/10 text-primary shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm relative z-10 mx-0 md:mx-auto">
                                                                <Building2 className="h-5 w-5" />
                                                            </div>
                                                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-3rem)] bg-muted/30 p-4 rounded-xl border border-border/50 hover:border-primary/20 hover:shadow-md transition-all">
                                                                <div className="flex flex-col gap-1">
                                                                    <h4 className="font-bold text-sm text-foreground">{exp.title?.name || "Unknown Title"}</h4>
                                                                    <div className="text-sm font-medium text-muted-foreground">{exp.company?.name || "Unknown Company"}</div>
                                                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground/80 mt-2 uppercase tracking-wider">
                                                                        <Calendar className="h-3 w-3" />
                                                                        {exp.start_date || "Unknown"} - {exp.end_date || "Present"}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-sm text-muted-foreground">No experience data available.</div>
                                            )}
                                        </div>

                                        {/* Education Section */}
                                        <div className="bg-white dark:bg-card border border-border/60 rounded-lg p-6">
                                            <h3 className="text-base font-bold text-foreground mb-6 flex items-center gap-2 border-b border-border/50 pb-3">
                                                <GraduationCap className="h-4 w-4 text-muted-foreground" /> Education
                                            </h3>
                                            {selectedDrawerPerson.education && selectedDrawerPerson.education.length > 0 ? (
                                                <div className="space-y-5">
                                                    {selectedDrawerPerson.education.map((edu: any, i: number) => (
                                                        <div key={i} className="flex gap-4 p-4 rounded-xl border border-border/50 hover:bg-muted/30 transition-colors">
                                                            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                                                <GraduationCap className="h-5 w-5" />
                                                            </div>
                                                            <div className="flex-1">
                                                                <h4 className="font-bold text-sm text-foreground">{edu.school?.name || "Unknown School"}</h4>
                                                                <div className="text-sm font-medium text-muted-foreground mt-1">
                                                                    {(edu.degrees || []).join(", ")}
                                                                    {(edu.degrees?.length > 0 && edu.majors?.length > 0) ? " in " : ""}
                                                                    {(edu.majors || []).join(", ")}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-sm text-muted-foreground">No education data available.</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </SheetContent>
                </Sheet>
            </div>

            {/* Enrich Confirmation Dialog */}
            <Dialog open={!!confirmEnrichPerson} onOpenChange={(open) => !open && setConfirmEnrichPerson(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Unlock Contact Info?</DialogTitle>
                        <DialogDescription>
                            This will use <strong>10 credit</strong> to find the email and phone number for {confirmEnrichPerson?.first_name} {confirmEnrichPerson?.last_name}. Do you want to proceed?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmEnrichPerson(null)}>
                            Cancel
                        </Button>
                        <Button onClick={() => executeEnrich(confirmEnrichPerson)} className="gap-2">
                            <Sparkles className="h-4 w-4 text-amber-300" />
                            Unlock Data
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
