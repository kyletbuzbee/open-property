'use client'

import { ColumnDef } from '@tanstack/react-table'
import { ArrowUpDown, MoreHorizontal, ExternalLink, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

import { DataTable } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { deleteProperty } from '@/actions/properties'
import type { Property } from '@/types/database.types'

// ─────────────────────────────────────────────
// Column definitions
// ─────────────────────────────────────────────

function ActionsCell({ property }: { property: Property }) {
  async function handleDelete() {
    const { error } = await deleteProperty(property.id)
    if (error) {
      toast.error(`Failed to delete: ${error}`)
    } else {
      toast.success(`"${property.name}" deleted.`)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-8 w-8 p-0"
          aria-label={`Open actions for ${property.name}`}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href={`/dashboard/properties/${property.id}`}
            aria-label={`View ${property.name}`}
          >
            <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
            View Details
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleDelete}
          className="text-red-600 focus:text-red-600"
          aria-label={`Delete ${property.name}`}
        >
          <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const columns: ColumnDef<Property>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        aria-label="Sort by property name"
        className="-ml-4"
      >
        Property Name
        <ArrowUpDown className="ml-2 h-4 w-4" aria-hidden="true" />
      </Button>
    ),
    cell: ({ row }) => (
      <Link
        href={`/dashboard/properties/${row.original.id}`}
        className="font-medium text-blue-600 hover:underline"
        aria-label={`View ${row.getValue('name')}`}
      >
        {row.getValue('name')}
      </Link>
    ),
  },
  {
    accessorKey: 'address',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        aria-label="Sort by address"
        className="-ml-4"
      >
        Address
        <ArrowUpDown className="ml-2 h-4 w-4" aria-hidden="true" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="text-gray-600">{row.getValue('address')}</span>
    ),
  },
  {
    accessorKey: 'created_at',
    header: 'Added',
    cell: ({ row }) => {
      const date = new Date(row.getValue('created_at'))
      return (
        <span className="text-sm text-gray-500">
          {date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </span>
      )
    },
  },
  {
    id: 'status',
    header: 'Status',
    cell: () => (
      <Badge
        variant="secondary"
        className="rounded-full bg-green-100 text-green-700"
      >
        Active
      </Badge>
    ),
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: ({ row }) => <ActionsCell property={row.original} />,
  },
]

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

interface PropertiesTableProps {
  properties: Property[]
}

export function PropertiesTable({ properties }: PropertiesTableProps) {
  return (
    <DataTable
      columns={columns}
      data={properties}
      filterColumn="name"
      filterPlaceholder="Search properties…"
    />
  )
}
