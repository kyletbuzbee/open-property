'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CreateLeaseForm } from '@/components/forms/create-lease-form'
import type { VacantUnit } from '@/actions/leases'

interface CreateLeaseDialogProps {
  units: VacantUnit[]
}

/**
 * Create Lease Dialog (Client Component)
 * Provides a trigger button + modal dialog wrapping the CreateLeaseForm.
 * Receives vacant units as a prop from the server-side LeasesPage.
 */
export function CreateLeaseDialog({ units }: CreateLeaseDialogProps) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          className="rounded-xl gap-2"
          aria-label="Create a new lease"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Lease
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>Create New Lease</DialogTitle>
          <DialogDescription>
            Link a tenant to a vacant unit. The tenant must already have an
            OpenProperty account.
          </DialogDescription>
        </DialogHeader>

        <CreateLeaseForm
          units={units}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
