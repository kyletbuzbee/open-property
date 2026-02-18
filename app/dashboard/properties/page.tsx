import { getProperties } from '@/actions/properties'
import { PropertiesTable } from './properties-table'
import { Button } from '@/components/ui/button'
import { PlusCircle } from 'lucide-react'
import Link from 'next/link'

/**
 * All Properties Page (Server Component)
 * Fetches properties and passes them to the client-side Data Table.
 */
export default async function PropertiesPage() {
  const { data: properties, error } = await getProperties()

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Properties</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage all properties under your account
          </p>
        </div>
        <Link href="/dashboard/properties/new">
          <Button
            className="rounded-xl"
            aria-label="Add a new property"
          >
            <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
            Add Property
          </Button>
        </Link>
      </div>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Data Table */}
      <PropertiesTable properties={properties} />
    </div>
  )
}
