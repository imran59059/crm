import React from 'react'

export function Footer() {
    return (
        <footer className="border-t border-border bg-card py-4 px-6 mt-auto">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                    © {new Date().getFullYear()} ViTWO CRM. All rights reserved.
                </p>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                    <span className="uppercase tracking-wider">Powered by</span>
                    <a
                        href="https://wazo.one"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:text-primary/80 transition-colors font-semibold"
                    >
                        Wazo Solutions
                    </a>
                </div>
            </div>
        </footer>
    )
}
