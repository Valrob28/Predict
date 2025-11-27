import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { SolanaProviders } from "@/providers/SolanaProviders";
import { PredictionProvider } from "@/providers/PredictionProvider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Solana Binary Options MVP",
  description: "Lightweight binary options prediction demo running on Solana devnet.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SolanaProviders>
          <PredictionProvider>{children}</PredictionProvider>
        </SolanaProviders>
      </body>
    </html>
  );
}
