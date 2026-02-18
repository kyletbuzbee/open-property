'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Building2,
  DoorOpen,
  FileText,
  Wrench,
  CreditCard,
  Users,
  LogOut,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import type { UserRole } from '@/types/database.types'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

// ─────────────────────────────────────────────
// Nav item definitions per role
// ─────────────────────────────────────────────

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
}

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'All Properties', href: '/dashboard/properties', icon: Building2 },
  { label: 'All Units', href: '/dashboard/units', icon: DoorOpen },
  { label: 'Leases', href: '/dashboard/leases', icon: FileText },
  { label: 'Maintenance', href: '/dashboard/maintenance', icon: Wrench },
  { label: 'Payments', href: '/dashboard/payments', icon: CreditCard },
  { label: 'Tenants', href: '/dashboard/tenants', icon: Users },
]

const LANDLORD_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Properties', href: '/dashboard/properties', icon: Building2 },
  { label: 'Units', href: '/dashboard/units', icon: DoorOpen },
  { label: 'Leases', href: '/dashboard/leases', icon: FileText },
  { label: 'Maintenance', href: '/dashboard/maintenance', icon: Wrench },
  { label: 'Payments', href: '/dashboard/payments', icon: CreditCard },
]

const TENANT_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Lease', href: '/dashboard/leases', icon: FileText },
  { label: 'Pay Rent', href: '/dashboard/payments', icon: CreditCard },
  { label: 'Maintenance Requests', href: '/dashboard/maintenance', icon: Wrench },
]

function getNavItems(role: UserRole | null): NavItem[] {
  switch (role) {
    case 'admin':
      return ADMIN_NAV
    case 'landlord':
      return LANDLORD_NAV
    case 'tenant':
      return TENANT_NAV
    default:
      return TENANT_NAV
  }
}

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

interface SidebarProps {
  role: UserRole | null
  fullName: string | null
  email: string | null
}

export function Sidebar({ role, fullName, email }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const navItems = getNavItems(role)

  const initials = fullName
    ? fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'OP'

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-gray-200 px-6">
        <Building2 className="h-6 w-6 text-blue-600" aria-hidden="true" />
        <span className="text-lg font-bold text-gray-900">OpenProperty</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        <ul className="space-y-1" role="list">
          {navItems.map((item) => {
            const Icon = item.icon
            // Exact match for dashboard root, prefix match for sub-routes
            const isActive =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href)

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {isActive && (
                    <ChevronRight className="ml-auto h-3 w-3" aria-hidden="true" />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <Separator />

      {/* Role badge */}
      {role && (
        <div className="px-6 py-2">
          <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-700">
            {role}
          </span>
        </div>
      )}

      {/* User section */}
      <div className="flex items-center gap-3 px-4 py-4">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900">
            {fullName ?? 'User'}
          </p>
          <p className="truncate text-xs text-gray-500">{email ?? ''}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleSignOut}
          aria-label="Sign out"
          className="flex-shrink-0 text-gray-400 hover:text-gray-600"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </aside>
  )
}
