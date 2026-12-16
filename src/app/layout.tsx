import type { Metadata } from "next";
import Link from "next/link";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Practice Problem Generator: free Ontario math worksheets",
  description:
    "Free, open-source worksheet generator for Ontario Grades 9-12 math: Mild/Medium/Spicy tiers, KTCA tagging, verified answer keys and editable Word export.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-CA" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-6 border-b border-slate-200 bg-white px-4 print:hidden">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Practice Problem <span className="text-indigo-600">Generator</span>
          </Link>
          <nav className="flex gap-4 text-sm font-medium text-slate-600">
            <Link href="/builder" className="hover:text-indigo-600">
              Worksheet builder
            </Link>
            <Link href="/practice" className="hover:text-indigo-600">
              Student practice
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
