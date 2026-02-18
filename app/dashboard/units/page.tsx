import { getUnits } from '@/actions/units'
import { getProperties } from '@/actions/properties'
import { AddUnitDialog } from './add-unit-dialog'
import { Badge } from '@/components/ui/badge'
import { DataTable } from '@/components/data-table'
import { ColumnDef } from '@tanstack/react-table'
import type { Unit } from '@/types/database.types'

type UnitWithProperty = Unit & { property: { name: string } }

const columns: ColumnDef<UnitWithProperty>[] = [
  {
    accessorKey: 'unit_number',
    header: 'Unit #',
    cell: ({ row }) => (
      <span className="font-medium">{row.getValue('unit_number')}</span>
    ),
  },
  {
    id: 'property',
    header: 'Property',
    accessorFn: (row) => row.property?.name ?? '—',
    cell: ({ getValue }) => (
      <span className="text-gray-600">{getValue() as string}</span>
    ),
  },
  {
    accessorKey: 'bedrooms',
    header: 'Beds',
    cell: ({ row }) => `${row.getValue('bedrooms')} bd`,
  },
  {
    accessorKey: 'bathrooms',
    header: 'Baths',
    cell: ({ row }) => `${row.getValue('bathrooms')} ba`,
  },
  {
    accessorKey: 'sq_ft',
    header: 'Sq Ft',
    cell: ({ row }) => {
      const sqFt = row.getValue('sq_ft') as number
      return sqFt.toLocaleString()
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.getValue('status') as string
      const colorMap: Record<string, string> = {
        vacant: 'bg-green-100 text-green-700',
        occupied: 'bg-blue-100 text-blue-700',
        maintenance: 'bg-orange-100 text-orange-700',
      }
      return (
        <Badge
          variant="secondary"
          className={`rounded-full capitalize ${colorMap[status] ?? ''}`}
        >
          {status}
        </Badge>
      )
    },
  },
]

/**
 * Units Page (Server Component)
 * Lists all units for the landlord/admin.
 * Includes an "Add Unit" dialog button.
 */
export default async function UnitsPage() {
  const [{ data: units, error }, { data: properties }] = await Promise.all([
    getUnits(),
    getProperties(),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Units</h1>
          <p className="mt-1 text-sm text-gray-500">
            All units across your properties
          </p>
        </div>
        <AddUnitDialog properties={properties} />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        data={units}
        filterColumn="unit_number"
        filterPlaceholder="Search units…"
      />
    </div>
  )
}
