"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { useAuthStore } from "@/lib/store/auth-store"
import { loginSchema, type LoginFormData } from "@/lib/validations/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export function LoginForm() {
    const router = useRouter()
    const login = useAuthStore((state) => state.login)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
    })

    const onSubmit = async (data: LoginFormData) => {
        setIsSubmitting(true)
        try {
            await login(data)
            toast.success("Login successful.")
            router.push("/dashboard")
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Invalid credentials.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="w-full">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1">
                    <Input
                        id="email"
                        type="email"
                        placeholder="USERNAME"
                        className="h-12 border border-primary/200 rounded-sm text-primary/800 placeholder:text-gray-400 placeholder:tracking-widest focus-visible:ring-0 focus-visible:ring-offset-0 text-[11px]"
                        {...register("email")}
                        disabled={isSubmitting}
                    />
                    {errors.email && (
                        <p className="text-[10px] text-destructive text-left pl-1">{errors.email.message}</p>
                    )}
                </div>

                <div className="space-y-1">
                    <Input
                        id="password"
                        type="password"
                        placeholder="PASSWORD"
                        className="h-12 border border-primary/200 rounded-sm text-primary/800 placeholder:text-gray-400 placeholder:tracking-widest focus-visible:ring-0 focus-visible:ring-offset-0 text-[11px]"
                        {...register("password")}
                        disabled={isSubmitting}
                    />
                    {errors.password && (
                        <p className="text-[10px] text-destructive text-left pl-1">{errors.password.message}</p>
                    )}
                </div>

                <div className="pt-6">
                    <Button
                        type="submit"
                        className="h-12 w-full rounded-md bg-primary text-primary-foreground font-medium uppercase tracking-[0.2em] text-white hover:bg-primary/80 transition-all disabled:opacity-70"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            "Login"
                        )}
                    </Button>
                </div>
            </form>

            <div className="mt-8">
                <Link
                    href="#"
                    className="text-[10px] uppercase tracking-[0.2em] text-primary hover:text-primary transition-colors"
                >
                    Forgotten Your Password?
                </Link>
            </div>
        </div>
    )
}


