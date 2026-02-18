'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { createUnit } from '@/actions/units'
import { unitSchema, type UnitFormValues } from '@/lib/validations/unit'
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
import type { Property } from '@/types/database.types'

interface AddUnitFormProps {
  /** Pre-selected property — if provided, the property selector is hidden */
  defaultPropertyId?: string
  /** All properties the user owns (for the property selector dropdown) */
  properties: Property[]
  /** Optional callback after successful unit creation */
  onSuccess?: () => void
}

/**
 * Add Unit Form
 * Uses react-hook-form + zod for validation.
 * Calls the `createUnit` Server Action on submit.
 */
export function AddUnitForm({
  defaultPropertyId,
  properties,
  onSuccess,
}: AddUnitFormProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<UnitFormValues>({
    resolver: zodResolver(unitSchema),
    defaultValues: {
      property_id: defaultPropertyId ?? '',
      unit_number: '',
      bedrooms: 1,
      bathrooms: 1,
      sq_ft: 500,
      status: 'vacant',
    },
  })

  async function onSubmit(values: UnitFormValues) {
    setSubmitting(true)
    try {
      const { data, error } = await createUnit(values)

      if (error) {
        toast.error(error)
        return
      }

      toast.success(`Unit "${data?.unit_number}" created successfully!`)
      form.reset()
      onSuccess?.()
      router.refresh()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
        aria-label="Add new unit form"
      >
        {/* Property selector — only shown when no defaultPropertyId */}
        {!defaultPropertyId && (
          <FormField
            control={form.control}
            name="property_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Property</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger
                      className="rounded-xl"
                      aria-label="Select property"
                    >
                      <SelectValue placeholder="Select a property" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {properties.length === 0 ? (
                      <SelectItem value="none" disabled>
                        No properties found
                      </SelectItem>
                    ) : (
                      properties.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Unit Number */}
        <FormField
          control={form.control}
          name="unit_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Unit Number</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Apt 4B"
                  className="rounded-xl"
                  aria-label="Unit number"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Bedrooms & Bathrooms — side by side */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="bedrooms"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bedrooms</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    className="rounded-xl"
                    aria-label="Number of bedrooms"
                    {...field}
                    onChange={(e) => field.onChange(e.target.valueAsNumber)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="bathrooms"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bathrooms</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    step={0.5}
                    className="rounded-xl"
                    aria-label="Number of bathrooms"
                    {...field}
                    onChange={(e) => field.onChange(e.target.valueAsNumber)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Square Footage */}
        <FormField
          control={form.control}
          name="sq_ft"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Square Footage</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  placeholder="e.g. 850"
                  className="rounded-xl"
                  aria-label="Square footage"
                  {...field}
                  onChange={(e) => field.onChange(e.target.valueAsNumber)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Status */}
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger
                    className="rounded-xl"
                    aria-label="Unit status"
                  >
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="vacant">Vacant</SelectItem>
                  <SelectItem value="occupied">Occupied</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Submit button */}
        <Button
          type="submit"
          className="w-full rounded-xl"
          disabled={submitting}
          aria-label="Create new unit"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Creating…
            </>
          ) : (
            'Create Unit'
          )}
        </Button>
      </form>
    </Form>
  )
}
