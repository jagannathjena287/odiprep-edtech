import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/NavBar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OdiPrep AI - Odisha Exams Prep",
  description: "AI-powered EdTech platform for OSSC, OSSSC practice and PYQs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased max-w-[1920px] mx-auto min-h-screen bg-background text-foreground flex flex-col`}
      >
        <NavBar />
        <main className="flex-grow">
          {children}
        </main>
      </body>
    </html>
  );
}
