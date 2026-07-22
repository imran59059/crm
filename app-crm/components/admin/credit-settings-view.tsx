"use client"

import { useState, useEffect } from "react"
import { Search, Loader2, Coins, Plus, Settings, Building2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { tenantsApi } from "@/lib/api/tenants"
import { apiClient } from "@/lib/api/client"
import type { Tenant } from "@/lib/types/tenant"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

export function CreditSettingsView() {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [rechargeTenant, setRechargeTenant] = useState<Tenant | null>(null)
  const [amount, setAmount] = useState<string>("")
  const [description, setDescription] = useState<string>("Admin recharge")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Exchange rate logic
  const [exchangeRate, setExchangeRate] = useState<number>(1)
  const [isConfigOpen, setIsConfigOpen] = useState(false)
  const [tempRate, setTempRate] = useState<string>("1")
  const [isSavingRate, setIsSavingRate] = useState(false)

  // Service Pricing Logic
  const [isPricingConfigOpen, setIsPricingConfigOpen] = useState(false)
  const [servicePricing, setServicePricing] = useState<{ service_name: string, cost_in_credits: number }[]>([])
  const [isSavingPricing, setIsSavingPricing] = useState(false)

  useEffect(() => {
    fetchTenants()
    fetchExchangeRate()
  }, [])

  const fetchExchangeRate = async () => {
    try {
      const res = await apiClient.get<any>('/credits/exchange-rate')
      if (res && res.data && res.data.rate) {
        setExchangeRate(res.data.rate)
      }
    } catch (error) {
      console.error("Failed to load exchange rate", error)
    }
  }

  const handleSaveRate = async () => {
    const parsedRate = parseFloat(tempRate)
    if (isNaN(parsedRate) || parsedRate <= 0) {
      toast.error("Please enter a valid rate greater than 0")
      return
    }

    try {
      setIsSavingRate(true)
      const res = await apiClient.put<any>('/credits/exchange-rate', { rate: parsedRate })
      if (res && res.success) {
        setExchangeRate(parsedRate)
        setIsConfigOpen(false)
        toast.success("Exchange rate updated successfully")
      } else {
        throw new Error(res?.message || "Failed to update rate")
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred while updating rate")
    } finally {
      setIsSavingRate(false)
    }
  }

  const fetchServicePricing = async () => {
    try {
      const res = await apiClient.get<any>('/credits/pricing')
      if (res && res.data) {
        setServicePricing(res.data)
      }
    } catch (error) {
      console.error("Failed to load service pricing", error)
    }
  }

  const handleSavePricing = async (serviceName: string, newCostStr: string) => {
    const newCost = parseInt(newCostStr, 10)
    if (isNaN(newCost) || newCost < 0) {
      toast.error("Please enter a valid cost (0 or greater)")
      return
    }

    try {
      setIsSavingPricing(true)
      const res = await apiClient.put<any>('/credits/pricing', { serviceName, costInCredits: newCost })
      if (res && res.success) {
        setServicePricing(prev =>
          prev.map(p => p.service_name === serviceName ? { ...p, cost_in_credits: newCost } : p)
        )
        toast.success(`Pricing for ${serviceName} updated`)
      } else {
        throw new Error(res?.message || "Failed to update pricing")
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred while updating pricing")
    } finally {
      setIsSavingPricing(false)
    }
  }

  const fetchTenants = async () => {
    try {
      setIsLoading(true)
      const response = await tenantsApi.getAll()
      if (response && response.data) {
        setTenants(response.data)
      }
    } catch (error) {
      toast.error("Failed to load tenants. (Are you a platform admin?)")
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredTenants = tenants.filter((tenant) => {
    return (
      searchTerm === "" ||
      tenant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tenant.subdomain.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  const getTenantInitials = (tenant: Tenant) => {
    const nameParts = tenant.name.split(' ')
    if (nameParts.length > 1) {
      return (nameParts[0].charAt(0) + nameParts[1].charAt(0)).toUpperCase()
    }
    return tenant.name.charAt(0).toUpperCase()
  }

  const handleRecharge = async () => {
    if (!rechargeTenant) return
    const numAmount = parseInt(amount, 10)
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid amount greater than 0")
      return
    }

    const calculatedCredits = Math.floor(numAmount / exchangeRate)

    try {
      setIsSubmitting(true)

      const res = await apiClient.post('/credits/recharge', {
        targetTenantId: rechargeTenant.id,
        amount: calculatedCredits, // Send calculated credits to backend
        description: description || `Platform Admin recharged (Amount: ${numAmount}, Rate: ${exchangeRate})`
      })

      const data: any = res

      if (!data.success) {
        throw new Error(data.message || "Failed to recharge")
      }

      toast.success(`Successfully added ${calculatedCredits} credits to ${rechargeTenant.name}`)

      // Update the tenant list locally to reflect the new balance instantly
      setTenants(prev => prev.map(t => 
        t.id === rechargeTenant.id 
          ? { ...t, credit_balance: Number(t.credit_balance || 0) + calculatedCredits }
          : t
      ))

      setRechargeTenant(null)
      setAmount("")
      setDescription("Platform Admin recharge")
    } catch (error: any) {
      toast.error(error.message || "An error occurred during recharge")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)] bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] bg-background p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Coins className="w-6 h-6 text-yellow-500" />
            Platform Credit Management
          </h1>
          <p className="text-muted-foreground mt-1">Manage and recharge credits for tenants.</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              fetchServicePricing()
              setIsPricingConfigOpen(true)
            }}
            className="gap-2"
          >
            <Settings className="w-4 h-4" />
            Configure Pricing
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setTempRate(exchangeRate.toString())
              setIsConfigOpen(true)
            }}
            className="gap-2"
          >
            <Settings className="w-4 h-4" />
            Configure Rate (1 Credit = {exchangeRate} Amount)
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm flex flex-col flex-1 overflow-hidden">
        <div className="p-4 border-b border-border">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              placeholder="Search tenants by name or subdomain..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-border bg-background text-foreground rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {filteredTenants.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <Building2 className="w-12 h-12 mb-2 opacity-20" />
              <p>No tenants found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTenants.map((tenant) => (
                <div key={tenant.id} className="p-4 rounded-xl border border-border bg-background hover:shadow-md transition-shadow flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm flex-shrink-0">
                      {getTenantInitials(tenant)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-foreground truncate" title={tenant.name}>
                          {tenant.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-xs text-muted-foreground truncate max-w-[150px]" title={tenant.subdomain}>
                          {tenant.subdomain}.crm.com
                        </p>
                      </div>
                      <span className="flex mt-2 w-fit items-center text-[10px] font-medium bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">
                        <Coins className="w-3 h-3 mr-1" />
                        {tenant.credit_balance || 0}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-4 flex-shrink-0 bg-yellow-500/10 text-yellow-700 hover:bg-yellow-500/20 hover:text-yellow-800 border-yellow-500/20"
                    onClick={() => setRechargeTenant(tenant)}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Recharge
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recharge Dialog */}
      <Dialog open={!!rechargeTenant} onOpenChange={(open) => {
        if (!open) {
          setRechargeTenant(null)
          setAmount("")
          setDescription("Platform Admin recharge")
        }
      }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Recharge Credits</DialogTitle>
            <DialogDescription>
              Add credits to <strong>{rechargeTenant?.name}</strong>'s account.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="amount" className="text-right text-sm font-medium">
                Amount
              </label>
              <div className="col-span-3">
                <Input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 500"
                  min="1"
                />
                {amount && !isNaN(parseInt(amount, 10)) && (
                  <p className="text-xs text-muted-foreground mt-2 font-medium">
                    = {Math.floor(parseInt(amount, 10) / exchangeRate)} Credits
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="description" className="text-right text-sm font-medium">
                Note
              </label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="col-span-3"
                placeholder="Description for logs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setRechargeTenant(null)
              setAmount("")
              setDescription("Platform Admin recharge")
            }} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleRecharge} disabled={isSubmitting || !amount}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing
                </>
              ) : (
                "Recharge"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Config Dialog */}
      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Configure Exchange Rate</DialogTitle>
            <DialogDescription>
              Set how many credits a tenant receives for 1 unit of payment amount.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="tempRate" className="text-right text-sm font-medium">
                Rate
              </label>
              <div className="col-span-3 flex items-center gap-2">
                <span className="text-sm text-muted-foreground font-medium">1 Credit =</span>
                <Input
                  id="tempRate"
                  type="number"
                  step="0.01"
                  value={tempRate}
                  onChange={(e) => setTempRate(e.target.value)}
                  className="w-24"
                  min="0.01"
                />
                <span className="text-sm text-muted-foreground font-medium">Amount</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfigOpen(false)} disabled={isSavingRate}>
              Cancel
            </Button>
            <Button onClick={handleSaveRate} disabled={isSavingRate || !tempRate}>
              {isSavingRate ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Service Pricing Config Dialog */}
      <Dialog open={isPricingConfigOpen} onOpenChange={setIsPricingConfigOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Configure Service Pricing</DialogTitle>
            <DialogDescription>
              Set the credit cost for different system features. Set to 0 to make it free.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[50vh] overflow-y-auto">
            {servicePricing.map((pricing) => (
              <div key={pricing.service_name} className="grid grid-cols-4 items-center gap-4 border-b pb-2">
                <label className="text-right text-xs font-medium col-span-2">
                  {pricing.service_name.replace(/_/g, ' ')}
                </label>
                <div className="col-span-2 flex items-center gap-2">
                  <Input
                    type="number"
                    min="0"
                    defaultValue={pricing.cost_in_credits}
                    onBlur={(e) => {
                      if (e.target.value !== pricing.cost_in_credits.toString()) {
                        handleSavePricing(pricing.service_name, e.target.value)
                      }
                    }}
                    disabled={isSavingPricing}
                    className="w-20 h-8 text-xs"
                  />
                  <span className="text-xs text-muted-foreground">Credits</span>
                </div>
              </div>
            ))}
            {servicePricing.length === 0 && (
              <p className="text-sm text-center text-muted-foreground">No services found.</p>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setIsPricingConfigOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
