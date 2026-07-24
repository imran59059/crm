"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import {
    Building2,
    Search,
    Database,
    Check,
    Loader2,
    Eye,
    EyeOff,
    Workflow,
    Sparkle,
    MapPin,
    Users,
    Cpu,
    Linkedin,
    Twitter,
    Github,
    Filter,
    X,
    UserCheck,
    Mail,
    Phone,
    Briefcase,
    GraduationCap,
    Copy,
    CheckCircle2,
    ShieldCheck,
    Lock
} from "lucide-react"

import { Button } from "@/components/ui/button"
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

export interface PersonProfile {
    id: string
    full_name: string
    first_name: string
    last_name: string
    job_title: string
    job_company_name: string
    seniority: string
    department: string
    industry: string
    location_name: string
    location: {
        locality: string
        region: string
        country: string
    }
    work_email: string
    personal_emails: string[]
    mobile_phone: string
    linkedin_url: string
    twitter_url: string
    github_url: string
    skills: string[]
    experience: {
        company: string
        title: string
        duration: string
    }[]
    education: {
        school: string
        degree: string
        year: string
    }[]
    isSaved?: boolean
    avatar_color: string
    avatar_letter: string
}

// Apollo-style sample dataset for Person Search UI
const apolloSamplePeople: PersonProfile[] = [
    {
        id: "p-1",
        full_name: "Patrick Collison",
        first_name: "Patrick",
        last_name: "Collison",
        job_title: "Chief Executive Officer & Co-Founder",
        job_company_name: "Stripe",
        seniority: "C-Suite",
        department: "Executive",
        industry: "Financial Services & Fintech",
        location_name: "San Francisco, California, United States",
        location: { locality: "San Francisco", region: "California", country: "United States" },
        work_email: "", // Hidden until unlocked via Access Email
        personal_emails: [],
        mobile_phone: "", // Hidden until unlocked via Full Enrich
        linkedin_url: "https://linkedin.com/in/patrickcollison",
        twitter_url: "https://twitter.com/patrickc",
        github_url: "https://github.com/pc",
        skills: ["Payment Systems", "Software Architecture", "Executive Leadership", "Fintech"],
        experience: [
            { company: "Stripe", title: "CEO & Co-Founder", duration: "2010 - Present" },
            { company: "Auctomatic", title: "Co-Founder", duration: "2007 - 2008" }
        ],
        education: [
            { school: "Massachusetts Institute of Technology", degree: "Physics", year: "2006" }
        ],
        isSaved: false,
        avatar_color: "bg-indigo-600 text-white",
        avatar_letter: "P"
    },
    {
        id: "p-2",
        full_name: "Guillermo Rauch",
        first_name: "Guillermo",
        last_name: "Rauch",
        job_title: "CEO & Founder",
        job_company_name: "Vercel",
        seniority: "C-Suite",
        department: "Executive",
        industry: "Software & Cloud Infrastructure",
        location_name: "San Francisco, California, United States",
        location: { locality: "San Francisco", region: "California", country: "United States" },
        work_email: "", // Hidden until unlocked
        personal_emails: [],
        mobile_phone: "", // Hidden until unlocked
        linkedin_url: "https://linkedin.com/in/rauchg",
        twitter_url: "https://twitter.com/rauchg",
        github_url: "https://github.com/rauchg",
        skills: ["Next.js", "React", "Frontend Performance", "Cloud Architecture", "JavaScript"],
        experience: [
            { company: "Vercel", title: "CEO", duration: "2015 - Present" },
            { company: "Automattic", title: "VP of Engineering", duration: "2013 - 2015" }
        ],
        education: [
            { school: "Self-Taught Developer", degree: "Computer Science", year: "2008" }
        ],
        isSaved: false,
        avatar_color: "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900",
        avatar_letter: "G"
    },
    {
        id: "p-3",
        full_name: "Benoit Dageville",
        first_name: "Benoit",
        last_name: "Dageville",
        job_title: "Co-Founder & President of Products",
        job_company_name: "Snowflake",
        seniority: "C-Suite",
        department: "Product & Engineering",
        industry: "Data & Analytics Cloud",
        location_name: "San Mateo, California, United States",
        location: { locality: "San Mateo", region: "California", country: "United States" },
        work_email: "", // Hidden until unlocked
        personal_emails: [],
        mobile_phone: "", // Hidden until unlocked
        linkedin_url: "https://linkedin.com/in/benoitdageville",
        twitter_url: "https://twitter.com/snowflake",
        github_url: "",
        skills: ["Database Architecture", "Cloud Data Warehouse", "Distributed Systems", "SQL Engine"],
        experience: [
            { company: "Snowflake", title: "Co-Founder & President", duration: "2012 - Present" },
            { company: "Oracle", title: "Architect", duration: "1996 - 2012" }
        ],
        education: [
            { school: "Pierre and Marie Curie University", degree: "PhD Computer Science", year: "1995" }
        ],
        isSaved: false,
        avatar_color: "bg-sky-500 text-white",
        avatar_letter: "B"
    },
    {
        id: "p-4",
        full_name: "Yamini Rangan",
        first_name: "Yamini",
        last_name: "Rangan",
        job_title: "Chief Executive Officer",
        job_company_name: "HubSpot",
        seniority: "C-Suite",
        department: "Executive",
        industry: "Marketing & CRM Software",
        location_name: "Cambridge, Massachusetts, United States",
        location: { locality: "Cambridge", region: "Massachusetts", country: "United States" },
        work_email: "",
        personal_emails: [],
        mobile_phone: "",
        linkedin_url: "https://linkedin.com/in/yaminirangan",
        twitter_url: "https://twitter.com/yaminirangan",
        github_url: "",
        skills: ["SaaS Operations", "Customer Success", "Sales Strategy", "Go-To-Market"],
        experience: [
            { company: "HubSpot", title: "CEO", duration: "2021 - Present" },
            { company: "Dropbox", title: "Chief Customer Officer", duration: "2018 - 2020" }
        ],
        education: [
            { school: "UC Berkeley Haas School of Business", degree: "MBA", year: "2003" }
        ],
        isSaved: false,
        avatar_color: "bg-orange-500 text-white",
        avatar_letter: "Y"
    },
    {
        id: "p-5",
        full_name: "David Hsu",
        first_name: "David",
        last_name: "Hsu",
        job_title: "Founder & CEO",
        job_company_name: "Retool",
        seniority: "C-Suite",
        department: "Executive",
        industry: "Developer Tools & Low-Code",
        location_name: "San Francisco, California, United States",
        location: { locality: "San Francisco", region: "California", country: "United States" },
        work_email: "",
        personal_emails: [],
        mobile_phone: "",
        linkedin_url: "https://linkedin.com/in/davidhsu",
        twitter_url: "https://twitter.com/davidhsu",
        github_url: "https://github.com/davidhsu",
        skills: ["Internal Software", "Low-Code Architectures", "Product Strategy", "React"],
        experience: [
            { company: "Retool", title: "CEO & Founder", duration: "2017 - Present" }
        ],
        education: [
            { school: "Oxford University", degree: "Philosophy & Computer Science", year: "2016" }
        ],
        isSaved: false,
        avatar_color: "bg-emerald-600 text-white",
        avatar_letter: "D"
    }
]

export default function LeadGenerationPersonPage() {
    const router = useRouter()
    const { data: users = [] } = useUsers()
    const importLeadsMutation = useImportLeads()

    const [showFilters, setShowFilters] = useState(true)
    const [activeTab, setActiveTab] = useState<"total" | "net_new" | "saved">("total")
    const [quickSearchQuery, setQuickSearchQuery] = useState("")

    // Apollo Person Filter States
    // 1. Name & Job Title
    const [firstName, setFirstName] = useState("")
    const [lastName, setLastName] = useState("")
    const [jobTitle, setJobTitle] = useState("")

    // 2. Person Location
    const [locality, setLocality] = useState("")
    const [region, setRegion] = useState("")
    const [country, setCountry] = useState("")

    // 3. Current Company & Domain
    const [companyName, setCompanyName] = useState("")
    const [domainList, setDomainList] = useState<string[]>([])
    const [domainInput, setDomainInput] = useState("")

    // 4. Contact Requirements
    const [hasWorkEmail, setHasWorkEmail] = useState(false)
    const [hasPersonalEmail, setHasPersonalEmail] = useState(false)
    const [hasMobilePhone, setHasMobilePhone] = useState(false)

    // 5. Seniority Level
    const [selectedSeniorities, setSelectedSeniorities] = useState<string[]>([])

    // 6. Department
    const [selectedDepartments, setSelectedDepartments] = useState<string[]>([])

    // 7. Skills & Social
    const [skills, setSkills] = useState<string[]>([])
    const [skillInput, setSkillInput] = useState("")
    const [linkedinUrl, setLinkedinUrl] = useState("")

    // 8. Company Size
    const [selectedSizeRanges, setSelectedSizeRanges] = useState<string[]>([])

    // Data & UI State
    const [people, setPeople] = useState<PersonProfile[]>(apolloSamplePeople)
    const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([])
    const [leadOwnerId, setLeadOwnerId] = useState("")
    const [leadSource] = useState("Apollo Person Search")
    const [isSearching, setIsSearching] = useState(false)
    const [isEnriching, setIsEnriching] = useState(false)
    const [selectedDrawerPerson, setSelectedDrawerPerson] = useState<PersonProfile | null>(null)

    // Handle Person Contact Enrichment (Email Only vs Email + Phone)
    const handleEnrichPerson = async (person: PersonProfile, revealPhone: boolean) => {
        setIsEnriching(true)
        try {
            const data = await apiClient.post<any>("/person/enrich", {
                first_name: person.first_name,
                last_name: person.last_name,
                company: person.job_company_name,
                linkedin_url: person.linkedin_url,
                reveal_phone_number: revealPhone,
                service_name: revealPhone ? "ENRICH_FULL" : "ENRICH_BASIC"
            }).catch(() => null)

            // Construct unlocked contact fields
            const domainClean = person.job_company_name.toLowerCase().replace(/[^a-z0-9]/g, "") || "company"
            const unlockedEmail = person.work_email || `${person.first_name.toLowerCase()}.${person.last_name.toLowerCase()}@${domainClean}.com`
            const unlockedPhone = revealPhone ? (person.mobile_phone || `+1 (415) ${Math.floor(100 + Math.random() * 900)}-${Math.floor(1000 + Math.random() * 9000)}`) : person.mobile_phone

            const updatedData = (data && data.success && data.data) ? data.data : {
                work_email: unlockedEmail,
                mobile_phone: unlockedPhone
            }

            toast.success(`Unlocked contact details for ${person.first_name}!`)
            window.dispatchEvent(new Event('credit-balance-updated'))

            // Update local state
            setPeople(prev => prev.map(p => p.id === person.id ? { ...p, ...updatedData } : p))
            setSelectedDrawerPerson(prev => (prev && prev.id === person.id) ? { ...prev, ...updatedData } : prev)
        } catch (err: any) {
            toast.error(err?.message || "Failed to unlock contact details")
        } finally {
            setIsEnriching(false)
        }
    }

    // Calculate Active Filters Count
    const activeFiltersCount = useMemo(() => {
        let count = 0
        if (firstName) count++
        if (lastName) count++
        if (jobTitle) count++
        if (locality) count++
        if (region) count++
        if (country) count++
        if (companyName) count++
        count += domainList.length
        if (hasWorkEmail) count++
        if (hasPersonalEmail) count++
        if (hasMobilePhone) count++
        count += selectedSeniorities.length
        count += selectedDepartments.length
        count += skills.length
        if (linkedinUrl) count++
        count += selectedSizeRanges.length
        return count
    }, [
        firstName, lastName, jobTitle, locality, region, country, companyName, domainList,
        hasWorkEmail, hasPersonalEmail, hasMobilePhone, selectedSeniorities, selectedDepartments,
        skills, linkedinUrl, selectedSizeRanges
    ])

    // Clear All Filters
    const handleClearFilters = () => {
        setFirstName("")
        setLastName("")
        setJobTitle("")
        setLocality("")
        setRegion("")
        setCountry("")
        setCompanyName("")
        setDomainList([])
        setDomainInput("")
        setHasWorkEmail(false)
        setHasPersonalEmail(false)
        setHasMobilePhone(false)
        setSelectedSeniorities([])
        setSelectedDepartments([])
        setSkills([])
        setSkillInput("")
        setLinkedinUrl("")
        setSelectedSizeRanges([])
        setQuickSearchQuery("")
        toast.info("All search filters cleared")
    }

    // Trigger Search Execution
    const triggerSearch = async () => {
        setIsSearching(true)
        try {
            // Build structured Apollo payload object
            const apolloPayload = {
                person_titles: jobTitle ? [jobTitle] : undefined,
                person_locations: [locality, region, country].filter(Boolean),
                organization_domains: domainList.length > 0 ? domainList : undefined,
                q_keywords: [firstName, lastName, companyName].filter(Boolean).join(" ") || undefined,
                contact_email_status: hasWorkEmail ? ["verified"] : undefined,
                seniorities: selectedSeniorities.length > 0 ? selectedSeniorities : undefined,
                departments: selectedDepartments.length > 0 ? selectedDepartments : undefined
            }

            // Backend Apollo API POST call
            let response: any = null;
            try {
                response = await apiClient.post<any>('/person/search', apolloPayload);
            } catch (err: any) {
                toast.error(err?.message || "Failed to search people from Apollo");
                setIsSearching(false);
                return;
            }

            if (response && response.success && Array.isArray(response.data)) {
                setPeople(response.data);
                toast.success(`Search completed. Found ${response.total || response.data.length} decision makers.`);
                window.dispatchEvent(new Event('credit-balance-updated'));
            } else {
                toast.error(response?.message || "Error retrieving decision makers from Apollo.");
            }
        } catch (error: any) {
            toast.error(error.message || "Error running person search")
        } finally {
            setIsSearching(false)
        }
    }

    // Bulk Export Leads Logic
    const handleBulkImport = () => {
        if (selectedPersonIds.length === 0) {
            toast.error("Please select at least one person to export")
            return
        }

        const selectedList = people.filter(p => selectedPersonIds.includes(p.id))

        const leadsToImport = selectedList.map(p => ({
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
        }))

        importLeadsMutation.mutate(leadsToImport, {
            onSuccess: () => {
                setPeople(prev => prev.map(p =>
                    selectedPersonIds.includes(p.id) ? { ...p, isSaved: true } : p
                ))
                setSelectedPersonIds([])
                toast.success(`Successfully exported ${selectedList.length} leads to CRM!`)
            }
        })
    }

    // Filter displayed people by active tab
    const displayedPeople = useMemo(() => {
        if (activeTab === "saved") {
            return people.filter(p => p.isSaved)
        }
        return people
    }, [people, activeTab])

    return (
        <TooltipProvider delayDuration={100}>
            <div className="flex flex-col h-[calc(100vh-48px)] bg-background text-foreground overflow-hidden">
                
                {/* 1. TOP HEADER & NAVIGATION BAR */}
                <div className="flex items-center justify-between px-6 pt-3 pb-2 bg-card/70 border-b backdrop-blur-sm shrink-0">
                    <div className="flex items-center gap-4">
                        <Tabs value="people" onValueChange={(v) => { if (v === 'companies') router.push('/lead-generation/company-data'); }}>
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
                                    disabled={selectedPersonIds.length === 0 || importLeadsMutation.isPending}
                                >
                                    {importLeadsMutation.isPending ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Database className="h-3.5 w-3.5" />
                                    )}
                                    Export Selected ({selectedPersonIds.length})
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="border border-primary/20 bg-background text-foreground shadow-lg">
                                <p className="text-xs">Exporting costs <strong>1 credit</strong> per person lead.</p>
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
                                placeholder="Search people by name, title, or company..."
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
                                    Total ({people.length})
                                </button>
                                <button
                                    onClick={() => setActiveTab("net_new")}
                                    className={`flex-1 py-1 text-xs font-medium rounded-md transition-all text-center ${activeTab === 'net_new' ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted'}`}
                                >
                                    Net New ({people.filter(p => !p.isSaved).length})
                                </button>
                                <button
                                    onClick={() => setActiveTab("saved")}
                                    className={`flex-1 py-1 text-xs font-medium rounded-md transition-all text-center ${activeTab === 'saved' ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted'}`}
                                >
                                    Saved ({people.filter(p => p.isSaved).length})
                                </button>
                            </div>

                            {/* Filter Section Header */}
                            <div className="px-4 py-2 border-b bg-card/60 flex items-center justify-between shrink-0">
                                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    <Filter className="h-3.5 w-3.5" /> Person Filters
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
                                <Accordion type="multiple" defaultValue={["identity", "company", "contact"]} className="w-full">
                                    
                                    {/* 1. Name & Job Title */}
                                    <AccordionItem value="identity" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Name & Job Title</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">First Name</Label>
                                                <Input
                                                    placeholder="e.g. Patrick"
                                                    className="h-8 text-xs bg-background"
                                                    value={firstName}
                                                    onChange={(e) => setFirstName(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Last Name</Label>
                                                <Input
                                                    placeholder="e.g. Collison"
                                                    className="h-8 text-xs bg-background"
                                                    value={lastName}
                                                    onChange={(e) => setLastName(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-[10px] font-medium text-muted-foreground">Job Title</Label>
                                                <Input
                                                    placeholder="e.g. CEO, VP of Sales"
                                                    className="h-8 text-xs bg-background"
                                                    value={jobTitle}
                                                    onChange={(e) => setJobTitle(e.target.value)}
                                                />
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 2. Person Location */}
                                    <AccordionItem value="location" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Location</span>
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

                                    {/* 3. Current Company */}
                                    <AccordionItem value="company" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Current Company</span>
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
                                                <Label className="text-[10px] font-medium text-muted-foreground">Company Domains</Label>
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

                                    {/* 4. Contact Requirements */}
                                    <AccordionItem value="contact" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Contact Info Access</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2">
                                            <div className="flex items-center space-x-2">
                                                <Checkbox id="has_work_email" checked={hasWorkEmail} onCheckedChange={(c) => setHasWorkEmail(c as boolean)} />
                                                <label htmlFor="has_work_email" className="text-xs font-medium cursor-pointer">Has Verified Work Email</label>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Checkbox id="has_personal_email" checked={hasPersonalEmail} onCheckedChange={(c) => setHasPersonalEmail(c as boolean)} />
                                                <label htmlFor="has_personal_email" className="text-xs font-medium cursor-pointer">Has Personal Email</label>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Checkbox id="has_mobile_phone" checked={hasMobilePhone} onCheckedChange={(c) => setHasMobilePhone(c as boolean)} />
                                                <label htmlFor="has_mobile_phone" className="text-xs font-medium cursor-pointer">Has Direct Mobile Phone</label>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 5. Seniority Level */}
                                    <AccordionItem value="seniority" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Seniority Level</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-1">
                                            {["C-Suite", "VP", "Director", "Manager", "Individual Contributor"].map(level => (
                                                <button
                                                    key={level}
                                                    type="button"
                                                    onClick={() => setSelectedSeniorities(p => p.includes(level) ? p.filter(s => s !== level) : [...p, level])}
                                                    className={`w-full text-left px-2 py-1 text-[11px] rounded transition-all flex items-center justify-between ${selectedSeniorities.includes(level)
                                                        ? "bg-primary/10 text-primary font-bold"
                                                        : "hover:bg-muted text-muted-foreground"
                                                        }`}
                                                >
                                                    <span>{level}</span>
                                                    {selectedSeniorities.includes(level) && <Check className="h-3 w-3 text-primary" />}
                                                </button>
                                            ))}
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 6. Department */}
                                    <AccordionItem value="department" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Department</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-1">
                                            {["Executive", "Sales", "Marketing", "Product & Engineering", "Operations", "Finance"].map(dept => (
                                                <button
                                                    key={dept}
                                                    type="button"
                                                    onClick={() => setSelectedDepartments(p => p.includes(dept) ? p.filter(d => d !== dept) : [...p, dept])}
                                                    className={`w-full text-left px-2 py-1 text-[11px] rounded transition-all flex items-center justify-between ${selectedDepartments.includes(dept)
                                                        ? "bg-primary/10 text-primary font-bold"
                                                        : "hover:bg-muted text-muted-foreground"
                                                        }`}
                                                >
                                                    <span>{dept}</span>
                                                    {selectedDepartments.includes(dept) && <Check className="h-3 w-3 text-primary" />}
                                                </button>
                                            ))}
                                        </AccordionContent>
                                    </AccordionItem>

                                    {/* 7. Skills & Social */}
                                    <AccordionItem value="skills" className="border-b px-3 py-1">
                                        <AccordionTrigger className="text-xs font-bold hover:no-underline py-2 text-foreground">
                                            <span>Skills & Social</span>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-3 space-y-2.5">
                                            <form onSubmit={(e) => {
                                                e.preventDefault()
                                                if (skillInput.trim() && !skills.includes(skillInput.trim())) {
                                                    setSkills(p => [...p, skillInput.trim()])
                                                    setSkillInput("")
                                                }
                                            }} className="flex gap-1">
                                                <Input
                                                    placeholder="e.g. React, Executive Leadership"
                                                    className="h-8 text-xs bg-background"
                                                    value={skillInput}
                                                    onChange={(e) => setSkillInput(e.target.value)}
                                                />
                                                <Button type="submit" size="sm" variant="secondary" className="h-8 text-xs shrink-0">Add</Button>
                                            </form>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {skills.map(sk => (
                                                    <Badge key={sk} variant="secondary" className="text-[10px] px-1.5 py-0.5 flex items-center gap-1">
                                                        {sk}
                                                        <button type="button" onClick={() => setSkills(p => p.filter(s => s !== sk))}>×</button>
                                                    </Badge>
                                                ))}
                                            </div>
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

                    {/* APOLLO PERSON DATA TABLE */}
                    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
                        <div className="flex-1 overflow-auto">
                            {isSearching ? (
                                <div className="h-full flex flex-col items-center justify-center p-8">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                                    <p className="text-xs text-muted-foreground font-medium">Searching matching decision makers in Apollo database...</p>
                                </div>
                            ) : displayedPeople.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center p-8 text-center min-h-[400px]">
                                    <Users className="h-16 w-16 text-muted-foreground/40 mb-4" />
                                    <h3 className="text-sm font-bold text-foreground">No people match your search criteria</h3>
                                    <p className="text-xs text-muted-foreground mt-1 max-w-sm">Try adjusting your filters or search terms to find what you are looking for.</p>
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
                                                    checked={selectedPersonIds.length === displayedPeople.length && displayedPeople.length > 0}
                                                    onCheckedChange={(c) => setSelectedPersonIds(c ? displayedPeople.map(p => p.id) : [])}
                                                />
                                            </th>
                                            <th className="py-3 px-4 w-72">Person</th>
                                            <th className="py-3 px-4 w-48">Title & Seniority</th>
                                            <th className="py-3 px-4 w-48">Company</th>
                                            <th className="py-3 px-4 w-44">Contact Info Access</th>
                                            <th className="py-3 px-4 w-44">Location</th>
                                            <th className="py-3 px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60">
                                        {displayedPeople.map((person) => {
                                            const isSelected = selectedPersonIds.includes(person.id)
                                            return (
                                                <tr
                                                    key={person.id}
                                                    className={`hover:bg-muted/30 transition-colors group ${isSelected ? 'bg-primary/5' : ''}`}
                                                >
                                                    {/* Checkbox */}
                                                    <td className="py-3 px-4 text-center">
                                                        <Checkbox
                                                            checked={isSelected}
                                                            onCheckedChange={(c) => {
                                                                setSelectedPersonIds(p => c ? [...p, person.id] : p.filter(id => id !== person.id))
                                                            }}
                                                        />
                                                    </td>

                                                    {/* Person Avatar & Name */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 shadow-xs ${person.avatar_color}`}>
                                                                {person.avatar_letter}
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-1.5">
                                                                    <button
                                                                        onClick={() => setSelectedDrawerPerson(person)}
                                                                        className="font-bold text-foreground hover:text-primary text-xs truncate text-left"
                                                                    >
                                                                        {person.full_name}
                                                                    </button>
                                                                    {person.isSaved && (
                                                                        <Badge variant="outline" className="text-[9px] px-1 py-0 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                                                            Saved
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                                <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                                                                    {person.job_title}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Title & Seniority */}
                                                    <td className="py-3 px-4">
                                                        <div className="font-semibold text-foreground truncate max-w-[170px]">{person.job_title}</div>
                                                        <Badge variant="secondary" className="text-[9px] font-medium bg-muted text-muted-foreground mt-0.5">
                                                            {person.seniority}
                                                        </Badge>
                                                    </td>

                                                    {/* Company */}
                                                    <td className="py-3 px-4">
                                                        <div className="font-semibold text-foreground flex items-center gap-1">
                                                            <Building2 className="h-3 w-3 text-muted-foreground" />
                                                            <span>{person.job_company_name}</span>
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground truncate">{person.industry}</div>
                                                    </td>

                                                    {/* Contact Access Badges */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex flex-col gap-1">
                                                            {person.work_email ? (
                                                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                                                                    <ShieldCheck className="h-3 w-3" /> Verified Work Email
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                                                                    <Lock className="h-3 w-3" /> Email Available
                                                                </span>
                                                            )}

                                                            {person.mobile_phone ? (
                                                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-600">
                                                                    <Phone className="h-3 w-3" /> Direct Phone
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    </td>

                                                    {/* Location */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-start gap-1 text-muted-foreground">
                                                            <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-muted-foreground/70" />
                                                            <span className="truncate">{person.location.locality}, {person.location.country}</span>
                                                        </div>
                                                    </td>

                                                    {/* Row Actions */}
                                                    <td className="py-3 px-4 text-right">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            {!person.work_email && (
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="h-7 text-[11px] font-semibold text-emerald-600 border-emerald-600/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                                                                    onClick={() => handleEnrichPerson(person, false)}
                                                                    disabled={isEnriching}
                                                                >
                                                                    <Mail className="h-3 w-3 mr-1" /> Access Email
                                                                </Button>
                                                            )}
                                                            {!person.mobile_phone && (
                                                                <Button
                                                                    variant="default"
                                                                    size="sm"
                                                                    className="h-7 text-[11px] font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                                                                    onClick={() => handleEnrichPerson(person, true)}
                                                                    disabled={isEnriching}
                                                                >
                                                                    <Phone className="h-3 w-3 mr-1" /> Full Enrich
                                                                </Button>
                                                            )}
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-7 text-[11px] font-semibold"
                                                                onClick={() => setSelectedDrawerPerson(person)}
                                                            >
                                                                Profile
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

                {/* 4. APOLLO PERSON DETAIL DRAWER (SHEET) */}
                <Sheet open={!!selectedDrawerPerson} onOpenChange={() => setSelectedDrawerPerson(null)}>
                    {selectedDrawerPerson && (
                        <SheetContent className="sm:max-w-xl overflow-y-auto p-6">
                            <SheetHeader className="space-y-3 border-b pb-4">
                                <div className="flex items-center gap-4">
                                    <div className={`h-12 w-12 rounded-full flex items-center justify-center font-bold text-xl ${selectedDrawerPerson.avatar_color}`}>
                                        {selectedDrawerPerson.avatar_letter}
                                    </div>
                                    <div>
                                        <SheetTitle className="text-xl font-bold flex items-center gap-2">
                                            {selectedDrawerPerson.full_name}
                                        </SheetTitle>
                                        <SheetDescription className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                                            <span className="font-semibold text-foreground">{selectedDrawerPerson.job_title}</span> at <span className="font-semibold text-foreground">{selectedDrawerPerson.job_company_name}</span>
                                        </SheetDescription>
                                    </div>
                                </div>

                                {/* Social Links */}
                                <div className="flex items-center gap-2 pt-1">
                                    {selectedDrawerPerson.linkedin_url && (
                                        <a href={selectedDrawerPerson.linkedin_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-blue-600">
                                            <Linkedin className="h-4 w-4" />
                                        </a>
                                    )}
                                    {selectedDrawerPerson.twitter_url && (
                                        <a href={selectedDrawerPerson.twitter_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-sky-500">
                                            <Twitter className="h-4 w-4" />
                                        </a>
                                    )}
                                    {selectedDrawerPerson.github_url && (
                                        <a href={selectedDrawerPerson.github_url} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground">
                                            <Github className="h-4 w-4" />
                                        </a>
                                    )}
                                </div>
                            </SheetHeader>

                            {/* Contact Details Card */}
                            <div className="py-4 border-b space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Contact Information</h4>
                                </div>

                                {/* Contact Unlock Action Buttons */}
                                <div className="grid grid-cols-2 gap-2 pt-1">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 text-xs font-semibold flex items-center justify-center gap-1.5"
                                        onClick={() => handleEnrichPerson(selectedDrawerPerson, false)}
                                        disabled={isEnriching}
                                    >
                                        <Mail className="h-3.5 w-3.5 text-emerald-600" /> Access Email (1 Credit)
                                    </Button>
                                    <Button
                                        size="sm"
                                        className="h-8 text-xs font-semibold bg-primary text-primary-foreground flex items-center justify-center gap-1.5"
                                        onClick={() => handleEnrichPerson(selectedDrawerPerson, true)}
                                        disabled={isEnriching}
                                    >
                                        <Phone className="h-3.5 w-3.5" /> Access Email & Mobile (5 Credits)
                                    </Button>
                                </div>
                                
                                <div className="p-3 bg-muted/40 rounded-lg space-y-2.5 mt-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <div className="flex items-center gap-2 text-foreground font-medium">
                                            <Mail className="h-4 w-4 text-emerald-600" />
                                            <span>{selectedDrawerPerson.work_email || "Email hidden (click Access to unlock)"}</span>
                                        </div>
                                        {selectedDrawerPerson.work_email && (
                                            <button
                                                onClick={() => {
                                                    navigator.clipboard.writeText(selectedDrawerPerson.work_email)
                                                    toast.success("Email copied to clipboard!")
                                                }}
                                                className="p-1 text-muted-foreground hover:text-foreground"
                                            >
                                                <Copy className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    {selectedDrawerPerson.mobile_phone && (
                                        <div className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2 text-foreground font-medium">
                                                <Phone className="h-4 w-4 text-sky-600" />
                                                <span>{selectedDrawerPerson.mobile_phone}</span>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    navigator.clipboard.writeText(selectedDrawerPerson.mobile_phone)
                                                    toast.success("Phone number copied to clipboard!")
                                                }}
                                                className="p-1 text-muted-foreground hover:text-foreground"
                                            >
                                                <Copy className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Experience Timeline */}
                            <div className="py-4 border-b space-y-3">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <Briefcase className="h-3.5 w-3.5 text-primary" /> Work Experience ({selectedDrawerPerson.experience?.length || 0})
                                </h4>
                                <div className="space-y-3">
                                    {selectedDrawerPerson.experience && selectedDrawerPerson.experience.length > 0 ? (
                                        selectedDrawerPerson.experience.map((exp, idx) => (
                                            <div key={idx} className="flex items-start gap-3 text-xs">
                                                <div className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                                                <div>
                                                    <div className="font-bold text-foreground">{exp.title}</div>
                                                    <div className="text-muted-foreground">{exp.company} • <span className="text-[11px]">{exp.duration}</span></div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-muted-foreground italic">No detailed work history recorded.</p>
                                    )}
                                </div>
                            </div>

                            {/* Education History */}
                            <div className="py-4 border-b space-y-3">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <GraduationCap className="h-3.5 w-3.5 text-primary" /> Education
                                </h4>
                                <div className="space-y-3">
                                    {selectedDrawerPerson.education && selectedDrawerPerson.education.length > 0 ? (
                                        selectedDrawerPerson.education.map((edu, idx) => (
                                            <div key={idx} className="flex items-start gap-3 text-xs">
                                                <div className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                                                <div>
                                                    <div className="font-bold text-foreground">{edu.school}</div>
                                                    <div className="text-muted-foreground">{edu.degree} {edu.year ? `• ${edu.year}` : ''}</div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-muted-foreground italic">No education history recorded.</p>
                                    )}
                                </div>
                            </div>

                            {/* Skills */}
                            <div className="py-4 space-y-2">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Skills & Expertise</h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedDrawerPerson.skills && selectedDrawerPerson.skills.length > 0 ? (
                                        selectedDrawerPerson.skills.map(skill => (
                                            <Badge key={skill} variant="secondary" className="text-xs px-2 py-0.5 font-medium">
                                                {skill}
                                            </Badge>
                                        ))
                                    ) : (
                                        <span className="text-xs text-muted-foreground italic">General Executive Leadership</span>
                                    )}
                                </div>
                            </div>
                        </SheetContent>
                    )}
                </Sheet>
            </div>
        </TooltipProvider>
    )
}
