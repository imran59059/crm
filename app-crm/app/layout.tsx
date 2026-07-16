import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
// import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'
import { ThemeProvider } from "@/components/theme-provider"
import { GlobalDrawer } from "@/components/shared/global-drawer"

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'WAZO CRM',
  description: 'Customer Relationship Management System',
  icons: {
    icon: [
      {
        url: '/images/favicon-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/images/favicon-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/images/favicon-32x32.png',
        sizes: '64x64',
        type: 'image/favicon-32x32.png',
      },
    ],
    apple: '/images/favicon-32x32.png',
  },
}



import QueryProvider from '@/components/providers/query-provider'

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`font-sans antialiased`}>
        <QueryProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <GlobalDrawer />
            <Toaster position="bottom-right" richColors />
          </ThemeProvider>
        </QueryProvider>
        {/* <Analytics /> */}
      </body>
    </html>
  )
}
