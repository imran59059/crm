"use client"

import { useState, useEffect } from "react"
import { Search, Loader2, Coins, Plus, Settings } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { usersApi } from "@/lib/api/users"
import { apiClient } from "@/lib/api/client"
import type { User } from "@/lib/types/users"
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
  const [users, setUsers] = useState<User[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [rechargeUser, setRechargeUser] = useState<User | null>(null)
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
    fetchUsers()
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

  const fetchUsers = async () => {
    try {
      setIsLoading(true)
      const response = await usersApi.getAll({
        search: searchTerm || undefined,
        include_admins: true
      })
      setUsers(response.data)
      // Note: Ideally, user balances are fetched with users or fetched separately.
      // If we don't have balances in user list, we can just show "Manage" 
      // or we can add a specific API for fetching all balances if it existed.
    } catch (error) {
      toast.error("Failed to load users")
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredUsers = users.filter((user) => {
    return (
      searchTerm === "" ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.first_name && user.first_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.last_name && user.last_name.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  })

  const getUserFullName = (user: User) => {
    if (user.first_name || user.last_name) {
      return `${user.first_name || ""} ${user.last_name || ""}`.trim()
    }
    return user.email
  }

  const getUserInitials = (user: User) => {
    const first = user.first_name?.charAt(0) || user.email.charAt(0)
    const last = user.last_name?.charAt(0) || ""
    return (first + last).toUpperCase()
  }

  const handleRecharge = async () => {
    if (!rechargeUser) return
    const numAmount = parseInt(amount, 10)
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid amount greater than 0")
      return
    }

    const calculatedCredits = Math.floor(numAmount / exchangeRate)

    try {
      setIsSubmitting(true)

      const res = await apiClient.post('/credits/recharge', {
        targetUserId: rechargeUser.id,
        amount: calculatedCredits, // Send calculated credits to backend
        description: description || `Admin recharged (Amount: ${numAmount}, Rate: ${exchangeRate})`
      })

      const data: any = res

      if (!data.success) {
        throw new Error(data.message || "Failed to recharge")
      }

      toast.success(`Successfully added ${calculatedCredits} credits to ${getUserFullName(rechargeUser)}`)

      // Dispatch event to update global header balance instantly
      window.dispatchEvent(new Event('credit-balance-updated'))

      // Update the user list locally to reflect the new balance instantly
      setUsers(prev => prev.map(u => 
        u.id === rechargeUser.id 
          ? { ...u, credit_balance: Number((u as any).credit_balance || 0) + calculatedCredits } as any
          : u
      ))

      setRechargeUser(null)
      setAmount("")
      setDescription("Admin recharge")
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
            Credit Settings
          </h1>
          <p className="text-muted-foreground mt-1">Manage and recharge credits for users.</p>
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
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-border bg-background text-foreground rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <Coins className="w-12 h-12 mb-2 opacity-20" />
              <p>No users found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.map((user) => (
                <div key={user.id} className="p-4 rounded-xl border border-border bg-background hover:shadow-md transition-shadow flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm flex-shrink-0">
                      {getUserInitials(user)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-foreground truncate" title={getUserFullName(user)}>
                          {getUserFullName(user)}
                        </p>
                        {user.is_super_admin && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-xs text-muted-foreground truncate max-w-[150px]" title={user.email}>
                          {user.email}
                        </p>
                      </div>
                      <span className="flex mt-2 w-fit items-center text-[10px] font-medium bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">
                        <Coins className="w-3 h-3 mr-1" />
                        {(user as any).credit_balance || 0}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-4 flex-shrink-0 bg-yellow-500/10 text-yellow-700 hover:bg-yellow-500/20 hover:text-yellow-800 border-yellow-500/20"
                    onClick={() => setRechargeUser(user)}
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
      <Dialog open={!!rechargeUser} onOpenChange={(open) => {
        if (!open) {
          setRechargeUser(null)
          setAmount("")
          setDescription("Admin recharge")
        }
      }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Recharge Credits</DialogTitle>
            <DialogDescription>
              Add credits to <strong>{rechargeUser && getUserFullName(rechargeUser)}</strong>'s account.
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
              setRechargeUser(null)
              setAmount("")
              setDescription("Admin recharge")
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
              Set how many credits a user receives for 1 unit of payment amount.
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
