import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { MaintenanceRequestForm } from '@/components/forms/maintenance-request-form'
import { DataTable } from '@/components/data-table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ColumnDef } from '@tanstack/react-table'
import type {
  MaintenanceTicket,
  TicketPriority,
  TicketCategory,
} from '@/types/database.types'

// ─────────────────────────────────────────────
// Phase 4: Extended color maps
// ─────────────────────────────────────────────

const priorityColors: Record<TicketPriority, string> = {
  low: 'bg-gray-100 text-gray-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-orange-100 text-orange-700',
  emergency: 'bg-red-100 text-red-700',
}

const categoryColors: Record<TicketCategory, string> = {
  plumbing: 'bg-blue-100 text-blue-700',
  electrical: 'bg-purple-100 text-purple-700',
  hvac: 'bg-teal-100 text-teal-700',
  appliance: 'bg-orange-100 text-orange-700',
  structural: 'bg-stone-100 text-stone-700',
  pest: 'bg-green-100 text-green-700',
  other: 'bg-gray-100 text-gray-700',
}

// ─────────────────────────────────────────────
// Column configs — Phase 4 adds AI summary column
// ─────────────────────────────────────────────

const ticketColumns: ColumnDef<MaintenanceTicket>[] = [
  {
    accessorKey: 'title',
    header: 'Issue',
    cell: ({ row }) => {
      const title = row.getValue('title') as string
      const summary = (row.original as MaintenanceTicket).summary
      return (
        <div>
          <span className="font-medium">{title}</span>
          {summary && (
            <p className="mt-0.5 text-xs text-gray-400 italic">{summary}</p>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: 'priority',
    header: 'Priority',
    cell: ({ row }) => {
      const priority = row.getValue('priority') as TicketPriority
      return (
        <Badge
          variant="secondary"
          className={`rounded-full capitalize ${priorityColors[priority] ?? ''}`}
        >
          {priority}
        </Badge>
      )
    },
  },
  {
    accessorKey: 'category',
    header: 'Category',
    cell: ({ row }) => {
      const category = row.getValue('category') as TicketCategory
      return (
        <Badge
          variant="secondary"
          className={`rounded-full capitalize ${categoryColors[category] ?? ''}`}
        >
          {category}
        </Badge>
      )
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.getValue('status') as string
      const statusColors: Record<string, string> = {
        open: 'bg-red-100 text-red-700',
        in_progress: 'bg-blue-100 text-blue-700',
        resolved: 'bg-green-100 text-green-700',
      }
      return (
        <Badge
          variant="secondary"
          className={`rounded-full capitalize ${statusColors[status] ?? ''}`}
        >
          {status.replace('_', ' ')}
        </Badge>
      )
    },
  },
  {
    accessorKey: 'created_at',
    header: 'Submitted',
    cell: ({ row }) => {
      const date = new Date(row.getValue('created_at'))
      return (
        <span className="text-sm text-gray-500">
          {date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      )
    },
  },
]

/**
 * Maintenance Page (Server Component) — Phase 4
 *
 * - Tenants: See a submit form + their own ticket history
 * - Landlords/Admins: See all tickets for their properties with AI summary
 */
export default async function MaintenancePage() {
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

  // Fetch tickets (RLS handles filtering by role automatically)
  const { data: tickets } = await supabase
    .from('maintenance_tickets')
    .select('*')
    .order('created_at', { ascending: false })

  // For tenant — fetch their active unit_id
  let tenantUnitId: string | null = null
  if (role === 'tenant') {
    const { data: lease } = await supabase
      .from('leases')
      .select('unit_id')
      .eq('tenant_id', user.id)
      .eq('status', 'active')
      .single()

    tenantUnitId = lease?.unit_id ?? null
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Maintenance</h1>
        <p className="mt-1 text-sm text-gray-500">
          {role === 'tenant'
            ? 'Submit and track your maintenance requests'
            : 'All maintenance tickets across your properties'}
        </p>
      </div>

      {/* Tenant: Submit form */}
      {role === 'tenant' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Submit form */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Submit a Request</CardTitle>
            </CardHeader>
            <CardContent>
              {tenantUnitId ? (
                <MaintenanceRequestForm unitId={tenantUnitId} />
              ) : (
                <p className="text-sm text-gray-500">
                  You need an active lease to submit a maintenance request.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Tenant's ticket history */}
          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">My Requests</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable
                columns={ticketColumns}
                data={tickets ?? []}
                filterColumn="title"
                filterPlaceholder="Search tickets…"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Landlord / Admin: All tickets table */}
      {(role === 'landlord' || role === 'admin') && (
        <DataTable
          columns={ticketColumns}
          data={tickets ?? []}
          filterColumn="title"
          filterPlaceholder="Search tickets…"
        />
      )}
    </div>
  )
}
