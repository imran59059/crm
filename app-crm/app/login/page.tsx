import { LoginForm } from "@/components/auth/login-form"

export default function LoginPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl mb-4">
                        <span className="text-2xl font-bold text-white">C</span>
                    </div>
                    <h1 className="text-3xl font-bold">CRM LOGIN</h1>
                    <p className="text-muted-foreground mt-2">Manage your business relationships</p>
                </div>
                <LoginForm />
            </div>
        </div>
    )
}
