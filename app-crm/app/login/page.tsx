import { LoginForm } from "@/components/auth/login-form"
import Image from "next/image"

export default function LoginPage() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br font-sans selection:bg-primary/20 selection:text-primary-foreground">
            <div className="relative flex w-full max-w-5xl flex-col items-center px-6 md:flex-row md:items-stretch md:divide-x md:divide-border">
                {/* Left side - Branding */}
                <div className="flex flex-1 flex-col items-center justify-center py-12 md:py-0 md:pr-12 lg:pr-24 bg-gradient-to-b from-background to-card/50 backdrop-blur-sm">
                    <div className="flex items-center gap-6">
                        {/* Logo */}
                        <div className="relative h-20 w-16">
                            <Image className="rounded-md" src="/images/android-chrome-192x192.png" alt="WAZO Logo" width={100} height={100} />
                        </div>
                        <h1 className="text-3xl font-medium tracking-wide text-foreground lg:text-4xl">
                            WAZO
                        </h1>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 font-medium italic text-center">Track, manage and resolve customer support requests seamlessly.</p>
                </div>

                {/* Right side - Login Form */}
                <div className="flex flex-1 flex-col justify-center py-12 md:py-0 md:pl-12 lg:pl-24 bg-gradient-to-b from-background to-card/50 backdrop-blur-sm">
                    <div className="mx-auto w-full max-w-sm text-center">
                        <h2 className="mb-2 text-4xl font-light tracking-widest text-foreground dark:text-card-foreground">Welcome</h2>
                        <p className="mb-10 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                            Please login to admin dashboard.
                        </p>

                        <LoginForm />
                    </div>
                </div>
            </div>
        </div>
    )
}
