'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { createLease } from '@/actions/leases'
import { leaseSchema, type LeaseFormValues } from '@/lib/validations/lease'
import type { VacantUnit } from '@/actions/leases'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface CreateLeaseFormProps {
  units: VacantUnit[]
  onSuccess: () => void
}

/**
 * Create Lease Form (Client Component)
 *
 * Allows landlords/admins to create a new lease by:
 * 1. Selecting a vacant unit
 * 2. Entering the tenant's email (must already have an account)
 * 3. Setting start/end dates, monthly rent (in $), and initial status
 */
export function CreateLeaseForm({ units, onSuccess }: CreateLeaseFormProps) {
  const [isPending, startTransition] = useTransition()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<LeaseFormValues>({
    resolver: zodResolver(leaseSchema),
    defaultValues: {
      unit_id: '',
      tenant_email: '',
      start_date: '',
      end_date: '',
      rent_amount_dollars: '' as unknown as number,
      status: 'active',
    },
  })

  function onSubmit(values: LeaseFormValues) {
    setServerError(null)
    startTransition(async () => {
      const result = await createLease(values)
      if (result.error) {
        setServerError(result.error)
        return
      }
      toast.success('Lease created successfully!', {
        description: `Tenant will be linked to the unit.`,
      })
      form.reset()
      onSuccess()
    })
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
        aria-label="Create new lease form"
      >
        {/* Unit selector */}
        <FormField
          control={form.control}
          name="unit_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Vacant Unit</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
              >
                <FormControl>
                  <SelectTrigger
                    className="rounded-xl"
                    aria-label="Select a vacant unit"
                  >
                    <SelectValue placeholder="Select a unit…" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {units.length === 0 ? (
                    <SelectItem value="__none__" disabled>
                      No vacant units available
                    </SelectItem>
                  ) : (
                    units.map((unit) => {
                      const propertyName =
                        unit.properties?.name ?? 'Unknown Property'
                      return (
                        <SelectItem key={unit.id} value={unit.id}>
                          {propertyName} — Unit {unit.unit_number}
                        </SelectItem>
                      )
                    })
                  )}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Tenant email */}
        <FormField
          control={form.control}
          name="tenant_email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tenant Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="tenant@example.com"
                  className="rounded-xl"
                  aria-label="Tenant email address"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Dates row */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="start_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start Date</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    className="rounded-xl"
                    aria-label="Lease start date"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="end_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End Date</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    className="rounded-xl"
                    aria-label="Lease end date"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Rent + Status row */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="rent_amount_dollars"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Monthly Rent ($)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    step={1}
                    placeholder="1200"
                    className="rounded-xl"
                    aria-label="Monthly rent in dollars"
                    {...field}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === ''
                          ? ('' as unknown as number)
                          : parseFloat(e.target.value)
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger
                      className="rounded-xl"
                      aria-label="Lease status"
                    >
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Server-side error */}
        {serverError && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {serverError}
          </p>
        )}

        <Button
          type="submit"
          className="w-full rounded-xl"
          disabled={isPending || units.length === 0}
          aria-label="Create lease"
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Creating…
            </>
          ) : (
            'Create Lease'
          )}
        </Button>
      </form>
    </Form>
  )
}
