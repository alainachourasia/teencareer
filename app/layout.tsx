import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import AuthNav from "@/components/auth/AuthNav";
import RocketMark from "@/components/brand/RocketMark";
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
  title: "TeenCareer",
  description: "First resume, interview practice, and job help for teens ages 14 to 18.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-neutral-200 bg-white print:hidden">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-blue-700">
              <RocketMark className="h-7 w-7" />
              TeenCareer
            </Link>
            <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm text-neutral-700">
              <Link href="/resume" className="hover:underline">
                Resume builder
              </Link>
              <Link href="/jobs" className="hover:underline">
                Jobs
              </Link>
              <Link href="/jobs-guide" className="hover:underline">
                Work rules
              </Link>
              <AuthNav />
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-neutral-200 bg-white py-4 text-center text-sm text-neutral-500 print:hidden">
          <Link href="/post" className="hover:underline">
            Post a job
          </Link>
          <span className="mx-2">·</span>
          <Link href="/privacy" className="hover:underline">
            Privacy policy
          </Link>
        </footer>
      </body>
    </html>
  );
}
