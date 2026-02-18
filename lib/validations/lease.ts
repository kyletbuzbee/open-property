import { z } from 'zod'

/**
 * Zod schema for creating a new lease.
 * Kept in lib/validations/ so it can be shared between
 * the server action ('use server') and client form components.
 */
export const leaseSchema = z
  .object({
    unit_id: z.string().uuid('Please select a unit'),
    tenant_email: z
      .string()
      .min(1, 'Tenant email is required')
      .email('Please enter a valid email address'),
    start_date: z.string().min(1, 'Start date is required'),
    end_date: z.string().min(1, 'End date is required'),
    // Input in dollars (e.g. 1200), stored as cents (120000) in the DB
    rent_amount_dollars: z
      .number({ message: 'Monthly rent must be a number' })
      .min(1, 'Rent must be at least $1')
      .max(100000, 'Rent seems too high — please verify'),
    status: z.enum(['active', 'pending', 'ended']),
  })
  .refine(
    (data) => new Date(data.end_date) > new Date(data.start_date),
    {
      message: 'End date must be after start date',
      path: ['end_date'],
    }
  )

export type LeaseFormValues = z.infer<typeof leaseSchema>
