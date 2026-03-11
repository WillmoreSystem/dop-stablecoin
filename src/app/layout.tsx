import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";
import { Providers } from "@/components/Providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DOP Stablecoin - Dominican Peso on Blockchain",
  description: "The first Dominican Peso stablecoin collateralized 1:1 with USDT on Ethereum, BNB Chain, and Tron. Secure, transparent, and decentralized.",
  keywords: ["DOP", "Dominican Peso", "Stablecoin", "USDT", "Ethereum", "BNB Chain", "Tron", "DeFi", "Blockchain"],
  authors: [{ name: "DOP Team" }],
  icons: {
    icon: "/images/logo-dop.png",
  },
  openGraph: {
    title: "DOP Stablecoin - Dominican Peso on Blockchain",
    description: "The first Dominican Peso stablecoin collateralized 1:1 with USDT on Ethereum, BNB Chain, and Tron.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DOP Stablecoin",
    description: "The first Dominican Peso stablecoin on public blockchains",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>
            {children}
            <Toaster />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
