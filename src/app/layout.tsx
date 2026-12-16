import type { Metadata } from "next";
import "./globals.css";
import { DemoSessionProvider } from "@/components/DemoSessionProvider";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = {
  title: "Feeding Hand — Surplus Food Rescue",
  description:
    "Connect surplus food from canteens, restaurants, and events with nearby students and NGOs through verified QR pickup.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAFAF7] text-[#1C1917] antialiased">
        <DemoSessionProvider>
          <AppHeader />
          <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </DemoSessionProvider>
      </body>
    </html>
  );
}
