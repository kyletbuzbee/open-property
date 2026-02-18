import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { CreditCard } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

/**
 * Payments Page (Server Component)
 * Landlords/admins see all payments across their leases.
 * Tenants see their own payment history.
 * Stripe integration (Phase 3) will add a "Pay Now" button here.
 */
export default async function PaymentsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = profile?.role ?? 'tenant'

  // Fetch payments — RLS auto-scopes to the current user's leases
  const { data: payments, error } = await supabase
    .from('payments')
    .select(`
      id,
      amount,
      status,
      due_date,
      stripe_payment_intent_id,
      created_at,
      leases (
        rent_amount,
        units (
          unit_number,
          properties (
            name
          )
        ),
        profiles!leases_tenant_id_fkey (
          full_name,
          email
        )
      )
    `)
    .order('due_date', { ascending: false })

  if (error) {
    console.error('[PaymentsPage] Error fetching payments:', error.message)
  }

  const paymentList = payments ?? []

  // Format amount from cents to dollars
  function formatAmount(cents: number): string {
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
      case 'paid':
        return 'default'
      case 'pending':
        return 'secondary'
      case 'failed':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {role === 'tenant' ? 'Pay Rent' : 'Payments'}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {role === 'tenant'
            ? 'View your payment history and upcoming rent'
            : 'Track all rent payments across your properties'}
        </p>
      </div>

      {/* Coming-soon notice for online payments */}
      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
        <span className="font-medium">Stripe payments coming in Phase 3.</span>{' '}
        Payment records are tracked below — online rent collection will be enabled soon.
      </div>

      {/* Empty state */}
      {paymentList.length === 0 && (
        <Card className="rounded-xl shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <CreditCard
              className="mb-4 h-10 w-10 text-gray-300"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-gray-500">No payment records</p>
            <p className="mt-1 text-xs text-gray-400">
              {role === 'tenant'
                ? 'Your rent payment history will appear here.'
                : 'Payment records will appear here once tenants start paying rent.'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Payment table */}
      {paymentList.length > 0 && (
        <Card className="rounded-xl shadow-sm overflow-hidden">
          <CardHeader className="border-b pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Payment History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm" aria-label="Payment history table">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Property / Unit</th>
                    {role !== 'tenant' && (
                      <th className="px-4 py-3 text-left font-medium">Tenant</th>
                    )}
                    <th className="px-4 py-3 text-left font-medium">Amount</th>
                    <th className="px-4 py-3 text-left font-medium">Due Date</th>
                    <th className="px-4 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paymentList.map((payment) => {
                    const lease = Array.isArray(payment.leases)
                      ? payment.leases[0]
                      : payment.leases
                    const unit = lease
                      ? Array.isArray(lease.units)
                        ? lease.units[0]
                        : lease.units
                      : null
                    const property = unit
                      ? Array.isArray(unit.properties)
                        ? unit.properties[0]
                        : unit.properties
                      : null
                    const tenant = lease
                      ? Array.isArray(lease.profiles)
                        ? lease.profiles[0]
                        : lease.profiles
                      : null

                    return (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-900">
                          <span className="font-medium">
                            {property?.name ?? '—'}
                          </span>
                          {unit?.unit_number && (
                            <span className="ml-1 text-gray-400">
                              #{unit.unit_number}
                            </span>
                          )}
                        </td>
                        {role !== 'tenant' && (
                          <td className="px-4 py-3 text-gray-600">
                            {tenant?.full_name ?? tenant?.email ?? '—'}
                          </td>
                        )}
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {formatAmount(payment.amount)}
                        </td>
                        <td className="px-4 py-3 text-gray-500">
                          {new Date(payment.due_date).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={statusColor(payment.status)}
                            className="capitalize"
                          >
                            {payment.status}
                          </Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
