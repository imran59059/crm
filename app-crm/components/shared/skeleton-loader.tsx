import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

interface SkeletonLoaderProps {
    type: "table" | "list" | "card" | "contact-row" | "kanban"
    count?: number
    className?: string
}

export function SkeletonLoader({ type, count = 5, className }: SkeletonLoaderProps) {
    const items = Array.from({ length: count })

    switch (type) {
        case "table":
            return (
                <div className={cn("w-full space-y-4", className)}>
                    <div className="border rounded-xl overflow-hidden bg-card shadow-sm">
                        <div className="bg-muted/50 h-12 flex items-center px-6 gap-4 border-b">
                            {[...Array(6)].map((_, i) => (
                                <Skeleton key={i} className="h-4 flex-1" />
                            ))}
                        </div>
                        {items.map((_, i) => (
                            <div key={i} className="border-b last:border-0 h-16 flex items-center px-6 gap-4">
                                <Skeleton className="h-10 w-10 rounded-full" />
                                {[...Array(5)].map((_, j) => (
                                    <Skeleton key={j} className="h-4 flex-1" />
                                ))}
                                <Skeleton className="h-8 w-8 rounded-lg" />
                            </div>
                        ))}
                    </div>
                </div>
            )

        case "list":
            return (
                <div className={cn("space-y-2 p-2", className)}>
                    {items.map((_, i) => (
                        <div key={i} className="flex items-center gap-2 p-3">
                            <Skeleton className="h-4 w-4 rounded-full" />
                            <Skeleton className="h-4 flex-1" />
                            <Skeleton className="h-4 w-6" />
                        </div>
                    ))}
                </div>
            )

        case "card":
            return (
                <div className={cn("grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3", className)}>
                    {items.map((_, i) => (
                        <div key={i} className="bg-card border rounded-2xl p-4 space-y-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-12 w-12 rounded-full" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-5 w-3/4 rounded-lg" />
                                    <Skeleton className="h-4 w-1/2 rounded-lg" />
                                </div>
                            </div>
                            <div className="space-y-3 pt-2">
                                <Skeleton className="h-4 w-full rounded-lg" />
                                <Skeleton className="h-4 w-full rounded-lg" />
                                <div className="flex justify-between items-center pt-2">
                                    <Skeleton className="h-3 w-12 rounded-lg" />
                                    <Skeleton className="h-7 w-32 rounded-full" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )

        case "contact-row":
            return (
                <div className={cn("space-y-3", className)}>
                    {items.map((_, i) => (
                        <div key={i} className="bg-card border rounded-2xl p-4 space-y-1 shadow-sm">
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-8 w-8 rounded-full" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-3 w-3/4 rounded-lg" />
                                    <Skeleton className="h-3 w-1/2 rounded-lg" />
                                </div>
                            </div>
                            <div className="space-y-3 pt-2">
                                <Skeleton className="h-3 w-full rounded-lg" />
                                <Skeleton className="h-3 w-full rounded-lg" />
                                <div className="flex justify-between items-center pt-2">
                                    <Skeleton className="h-2 w-12 rounded-lg" />
                                    <Skeleton className="h-3 w-32 rounded-full" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )

        case "kanban":
            return (
                <div className={cn("flex gap-4 h-full min-w-max p-6 overflow-x-auto", className)}>
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="w-80 flex-shrink-0 space-y-4">
                            <div className="flex items-center justify-between pb-2">
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-4 w-24 rounded-lg" />
                                    <Skeleton className="h-4 w-6 rounded-full" />
                                </div>
                                <Skeleton className="h-4 w-4 rounded-lg" />
                            </div>
                            <div className="space-y-3">
                                {[...Array(3)].map((_, j) => (
                                    <div key={j} className="bg-card border rounded-xl p-4 space-y-3 shadow-sm">
                                        <Skeleton className="h-4 w-3/4 rounded-lg" />
                                        <div className="flex items-center gap-2">
                                            <Skeleton className="h-4 w-4 rounded-full" />
                                            <Skeleton className="h-3 w-1/2 rounded-lg" />
                                        </div>
                                        <div className="flex justify-between items-center pt-2">
                                            <Skeleton className="h-4 w-16 rounded-lg" />
                                            <Skeleton className="h-6 w-6 rounded-full" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )

        default:
            return null
    }
}
