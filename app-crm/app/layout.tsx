import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
// import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'ViTWO CRM',
  description: 'Customer Relationship Management System',
  icons: {
    icon: [
      {
        url: '/crm-favicon.jpg',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/crm-favicon.jpg',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/crm-favicon.jpg',
        sizes: '64x64',
        type: 'image/jpeg',
      },
    ],
    apple: '/crm-favicon.jpg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans antialiased`}>
        {children}
        <Toaster position="bottom-right" richColors />
        {/* <Analytics /> */}
      </body>
    </html>
  )
}
