import Link from "next/link";
import { ArrowRight, Building2, ShieldCheck, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 py-4 md:px-12 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-blue-600" />
          <span className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            OpenProperty
          </span>
        </div>
        <div className="flex gap-4">
          <Button variant="ghost" asChild>
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Get Started</Link>
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center md:px-12">
        <div className="max-w-3xl space-y-8">
          <h1 className="text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 md:text-6xl">
            Modern Property Management <br />
            <span className="text-blue-600">Built for Scale</span>
          </h1>
          <p className="mx-auto max-w-2xl text-xl text-zinc-600 dark:text-zinc-400">
            Automate rent collection, streamline maintenance requests, and manage your entire portfolio from a single dashboard. 
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button size="lg" className="h-12 px-8 text-lg" asChild>
              <Link href="/signup">
                Start Managing Now <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-8 text-lg" asChild>
              <Link href="/login">Dashboard Access</Link>
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="mt-24 grid max-w-5xl gap-8 sm:grid-cols-3">
          <div className="flex flex-col items-center space-y-3 p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
              <ShieldCheck className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold">Secure Auth</h3>
            <p className="text-zinc-500 dark:text-zinc-400">Robust role-based access for landlords and tenants powered by Supabase.</p>
          </div>
          <div className="flex flex-col items-center space-y-3 p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
              <CreditCard className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold">Smart Payments</h3>
            <p className="text-zinc-500 dark:text-zinc-400">Automated Stripe integration for seamless rent collection and payouts.</p>
          </div>
          <div className="flex flex-col items-center space-y-3 p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
              <Building2 className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold">Portfolio View</h3>
            <p className="text-zinc-500 dark:text-zinc-400">Manage multiple properties and units with real-time occupancy status.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8 px-6 text-center text-zinc-500 dark:text-zinc-400">
        <p>© 2026 OpenProperty. All rights reserved.</p>
      </footer>
    </div>
  );
}
