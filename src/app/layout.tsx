import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/providers"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

export const metadata: Metadata = {
  title: "HerCare - Women's Health, Safety & Wellness",
  description:
    "A deeply personal, beautiful, and intelligent platform supporting women's hormonal health, PCOS, fitness, mental health, postpartum care, and personal safety.",
  keywords: [
    "women's health",
    "period tracker",
    "PCOS",
    "hormonal health",
    "postpartum care",
    "women's safety",
    "wellness",
    "femtech",
  ],
  authors: [{ name: "HerCare Team" }],
  creator: "HerCare",
  publisher: "HerCare",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    title: "HerCare - Women's Health, Safety & Wellness",
    description:
      "A deeply personal, beautiful, and intelligent platform supporting women's health and wellness.",
    siteName: "HerCare",
  },
  twitter: {
    card: "summary_large_image",
    title: "HerCare - Women's Health, Safety & Wellness",
    description:
      "A deeply personal, beautiful, and intelligent platform supporting women's health and wellness.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
