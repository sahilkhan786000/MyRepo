import type React from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import Script from "next/script"; // Import Script from Next.js

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Fitometer - Smart Gym Management System",
  description:
    "Fitometer is a modern gym CRM platform that helps you manage memberships, trainers, payments, schedules, and performance analytics effortlessly.",
  generator: "v0.dev",
  icons: {
    icon: "/logo-2.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Google Tag Manager Script */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-RWK1R7ZBVD"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-RWK1R7ZBVD');
          `}
        </Script>
      </head>
      <body className={inter.className}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
