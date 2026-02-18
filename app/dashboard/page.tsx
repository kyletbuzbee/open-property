import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, DoorOpen, FileText, Wrench } from 'lucide-react'

/**
 * Dashboard Overview Page (Server Component)
 * Shows role-appropriate summary stats.
 */
export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single()

  const role = profile?.role ?? 'tenant'
  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'

  // Fetch stats based on role
  let propertiesCount = 0
  let unitsCount = 0
  let openTicketsCount = 0
  let activeLeaseCount = 0

  if (role === 'admin' || role === 'landlord') {
    const [propertiesRes, unitsRes, ticketsRes] = await Promise.all([
      supabase
        .from('properties')
        .select('id', { count: 'exact', head: true }),
      supabase
        .from('units')
        .select('id', { count: 'exact', head: true }),
      supabase
        .from('maintenance_tickets')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open'),
    ])
    propertiesCount = propertiesRes.count ?? 0
    unitsCount = unitsRes.count ?? 0
    openTicketsCount = ticketsRes.count ?? 0
  }

  if (role === 'tenant') {
    const [leasesRes, ticketsRes] = await Promise.all([
      supabase
        .from('leases')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', user.id)
        .eq('status', 'active'),
      supabase
        .from('maintenance_tickets')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', user.id)
        .eq('status', 'open'),
    ])
    activeLeaseCount = leasesRes.count ?? 0
    openTicketsCount = ticketsRes.count ?? 0
  }

  const landlordStats = [
    {
      title: 'Total Properties',
      value: propertiesCount,
      icon: Building2,
      description: 'Properties under management',
    },
    {
      title: 'Total Units',
      value: unitsCount,
      icon: DoorOpen,
      description: 'Across all properties',
    },
    {
      title: 'Open Tickets',
      value: openTicketsCount,
      icon: Wrench,
      description: 'Awaiting resolution',
    },
  ]

  const tenantStats = [
    {
      title: 'Active Lease',
      value: activeLeaseCount > 0 ? 'Yes' : 'None',
      icon: FileText,
      description: 'Current lease status',
    },
    {
      title: 'Open Tickets',
      value: openTicketsCount,
      icon: Wrench,
      description: 'Maintenance requests open',
    },
  ]

  const stats = role === 'tenant' ? tenantStats : landlordStats

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {firstName} 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500 capitalize">
          {role} Dashboard
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title} className="rounded-xl shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {stat.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-blue-500" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                <p className="mt-1 text-xs text-gray-400">{stat.description}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
