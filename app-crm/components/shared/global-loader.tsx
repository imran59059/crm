"use client"

import { useLoadingStore } from "@/lib/store/use-loading-store"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function GlobalLoader() {
    const { isLoading, message } = useLoadingStore()

    if (!isLoading) return null

    return (
        <div className="absolute inset-0 z-[9999] flex flex-col items-center justify-center bg-background/60 backdrop-blur-[4px] animate-in fade-in duration-300">
            <div className="bg-background border rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4 min-w-[200px] animate-in zoom-in-95 duration-300">
                <div className="relative">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <div className="absolute inset-0 h-10 w-10 animate-ping rounded-full bg-primary/20" />
                </div>

                {message && (
                    <p className="text-sm font-medium animate-pulse text-muted-foreground tracking-wide">
                        {message}
                    </p>
                )}
            </div>
        </div>
    )
}
