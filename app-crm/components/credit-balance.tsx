"use client"

import { useEffect, useState } from "react"
import { Database, Loader2 } from "lucide-react"
import { apiClient } from "@/lib/api/client"

export function CreditBalance() {
    const [balance, setBalance] = useState<number | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        fetchBalance()

        const handleUpdate = () => {
            fetchBalance()
        }

        window.addEventListener('credit-balance-updated', handleUpdate)
        return () => window.removeEventListener('credit-balance-updated', handleUpdate)
    }, [])

    const fetchBalance = async () => {
        try {
            const res = await apiClient.get<any>('/credits/balance')
            if (res && res.data && typeof res.data.balance === 'number') {
                setBalance(res.data.balance)
            }
        } catch (error) {
            console.error("Failed to fetch credit balance:", error)
        } finally {
            setIsLoading(false)
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center w-24 h-8 bg-muted/30 rounded-md border border-border">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
            </div>
        )
    }

    if (balance === null) return null;

    return (
        <div className="text-xs text-foreground px-3 py-1.5 border border-primary/20 rounded-md font-medium flex items-center gap-1.5 transition-colors hover:bg-primary/20 cursor-default">
            <Database className="h-3.5 w-3.5 text-primary" />
            <strong>{balance} credits</strong> <span className="hidden sm:inline">remaining</span>
        </div>
    )
}
