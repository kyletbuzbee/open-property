import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getVacantUnitsForSelect } from '@/actions/leases'
import { CreateLeaseDialog } from './create-lease-dialog'

/**
 * Leases Page (Server Component)
 * Landlords/admins see all leases + a "Create Lease" button.
 * Tenants see only their own active lease.
 */
export default async function LeasesPage() {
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

  // Fetch leases scoped by role (RLS enforces access automatically)
  const { data: leases, error } = await supabase
    .from('leases')
    .select(`
      id,
      start_date,
      end_date,
      rent_amount,
      status,
      document_url,
      units (
        unit_number,
        properties (
          name,
          address
        )
      ),
      profiles!leases_tenant_id_fkey (
        full_name,
        email
      )
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[LeasesPage] Error fetching leases:', error.message)
  }

  const leaseList = leases ?? []

  // Fetch vacant units for the Create Lease dialog (landlord/admin only)
  const vacantUnits =
    role === 'tenant' ? [] : await getVacantUnitsForSelect()

  // Format rent from cents to dollars
  function formatRent(cents: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(cents / 100)
  }

  function statusColor(
    status: string
  ): 'default' | 'secondary' | 'destructive' {
    switch (status) {
      case 'active':
        return 'default'
      case 'pending':
        return 'secondary'
      case 'ended':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {role === 'tenant' ? 'My Lease' : 'Leases'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {role === 'tenant'
              ? 'View your current lease details'
              : 'Manage all leases across your properties'}
          </p>
        </div>

        {/* Create Lease button — landlord/admin only */}
        {role !== 'tenant' && (
          <CreateLeaseDialog units={vacantUnits} />
        )}
      </div>

      {/* Empty state */}
      {leaseList.length === 0 && (
        <Card className="rounded-xl shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FileText
              className="mb-4 h-10 w-10 text-gray-300"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-gray-500">No leases found</p>
            <p className="mt-1 text-xs text-gray-400">
              {role === 'tenant'
                ? 'You have no active leases at this time.'
                : 'Click "Create Lease" to link a tenant to a unit.'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Lease cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {leaseList.map((lease) => {
          // Supabase join returns object or array — handle both
          const unit = Array.isArray(lease.units) ? lease.units[0] : lease.units
          const property = unit
            ? Array.isArray(unit.properties)
              ? unit.properties[0]
              : unit.properties
            : null
          const tenant = Array.isArray(lease.profiles)
            ? lease.profiles[0]
            : lease.profiles

          return (
            <Card key={lease.id} className="rounded-xl shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold text-gray-900">
                    {property?.name ?? 'Unknown Property'}
                    {unit?.unit_number ? ` — Unit ${unit.unit_number}` : ''}
                  </CardTitle>
                  <Badge
                    variant={statusColor(lease.status)}
                    className="capitalize"
                  >
                    {lease.status}
                  </Badge>
                </div>
                {property?.address && (
                  <p className="text-xs text-gray-400">{property.address}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-gray-600">
                {/* Show tenant info only for landlord/admin */}
                {role !== 'tenant' && tenant && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Tenant</span>
                    <span className="font-medium">
                      {tenant.full_name ?? tenant.email ?? '—'}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-400">Rent</span>
                  <span className="font-medium">
                    {formatRent(lease.rent_amount)}/mo
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Start</span>
                  <span>{new Date(lease.start_date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">End</span>
                  <span>{new Date(lease.end_date).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
