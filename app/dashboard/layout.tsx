import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/sidebar'
import { Toaster } from '@/components/ui/sonner'
import type { UserRole } from '@/types/database.types'

/**
 * Dashboard Layout (Server Component)
 * Reads the authenticated user's profile and passes role/name to the Sidebar.
 * All /dashboard routes are protected — unauthenticated users are redirected
 * by middleware.ts, but we double-check here for safety.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // Get the authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect('/login')
  }

  // Fetch the user's profile (role, name, email)
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name, email')
    .eq('id', user.id)
    .single()

  const role = (profile?.role ?? 'tenant') as UserRole
  const fullName = profile?.full_name ?? user.email ?? null
  const email = profile?.email ?? user.email ?? null

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar — receives role for dynamic nav */}
      <Sidebar role={role} fullName={fullName} email={email} />

      {/* Main content area */}
      <main className="flex flex-1 flex-col overflow-y-auto">
        {/* Page content */}
        <div className="flex-1 p-6 lg:p-8">{children}</div>
      </main>

      {/* Global toast notifications */}
      <Toaster position="bottom-right" richColors />
    </div>
  )
}
