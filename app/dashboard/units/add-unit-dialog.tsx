'use client'

import { useState } from 'react'
import { PlusCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { AddUnitForm } from '@/components/forms/add-unit-form'
import type { Property } from '@/types/database.types'

interface AddUnitDialogProps {
  properties: Property[]
  defaultPropertyId?: string
}

/**
 * Add Unit Dialog
 * Wraps the AddUnitForm in a Shadcn Dialog for use on the Units page.
 */
export function AddUnitDialog({ properties, defaultPropertyId }: AddUnitDialogProps) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-xl" aria-label="Open add unit dialog">
          <PlusCircle className="mr-2 h-4 w-4" aria-hidden="true" />
          Add Unit
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[500px] rounded-2xl">
        <DialogHeader>
          <DialogTitle>Add a New Unit</DialogTitle>
          <DialogDescription>
            Fill in the details below to add a new unit to your property.
          </DialogDescription>
        </DialogHeader>

        <AddUnitForm
          properties={properties}
          defaultPropertyId={defaultPropertyId}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
