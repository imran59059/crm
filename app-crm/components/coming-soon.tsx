"use client"

import { Clock, Construction, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

export function ComingSoon() {
    const router = useRouter()

    return (
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] p-6 bg-background text-center">
            <div className="relative mb-8">
                <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full scale-150 animate-pulse" />
                <div className="relative bg-card border-2 border-primary/20 p-8 rounded-2xl shadow-2xl">
                    <Construction size={64} className="text-primary mx-auto mb-4 animate-bounce" />
                    <h2 className="text-3xl font-bold text-foreground mb-2">Coming Soon</h2>
                    <p className="text-muted-foreground max-w-md mx-auto">
                        This feature is currently under development. We're working hard to bring you something amazing!
                    </p>
                </div>
            </div>

            {/* <div className="flex flex-col sm:flex-row gap-4">
                <Button
                    onClick={() => router.back()}
                    variant="outline"
                    className="flex items-center gap-2"
                >
                    <ArrowLeft size={18} />
                    Go Back
                </Button>
                <Button
                    onClick={() => router.push("/dashboard")}
                    className="flex items-center gap-2"
                >
                    <Clock size={18} />
                    Notify Me
                </Button>
            </div> */}

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-2xl px-4">
                {[
                    { title: "Design Phase", status: "Completed", color: "text-green-500" },
                    { title: "Development", status: "In Progress", color: "text-blue-500" },
                    { title: "Final Testing", status: "Pending", color: "text-muted-foreground" },
                ].map((item, idx) => (
                    <div key={idx} className="bg-card/50 p-4 rounded-xl border border-border">
                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">{item.title}</p>
                        <p className={`text-sm font-medium ${item.color}`}>{item.status}</p>
                    </div>
                ))}
            </div>
        </div>
    )
}
