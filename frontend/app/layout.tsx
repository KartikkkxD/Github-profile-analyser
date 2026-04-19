import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Cursor from "@/components/Cursor";
import { AnalysisProvider } from "@/lib/analysisContext";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-display" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "CODEBASE ANALYZER // ∎",
  description: "AI-powered GitHub codebase analyzer. Neo-brutalist, fast, ruthless.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="font-sans paper-grid min-h-screen">
        <AnalysisProvider>
          <Cursor />
          {children}
        </AnalysisProvider>
      </body>
    </html>
  );
}
