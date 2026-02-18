import { z } from 'zod'

/**
 * Zod schema for unit creation/update.
 * Kept in a separate file so it can be imported by both
 * the Server Action (actions/units.ts) and Client Components
 * without violating the "use server" file constraint.
 */
export const unitSchema = z.object({
  property_id: z.string().uuid('Invalid property ID'),
  unit_number: z.string().min(1, 'Unit number is required'),
  bedrooms: z
    .number({ message: 'Bedrooms must be a number' })
    .int('Bedrooms must be a whole number')
    .min(0, 'Bedrooms cannot be negative'),
  bathrooms: z
    .number({ message: 'Bathrooms must be a number' })
    .min(0, 'Bathrooms cannot be negative'),
  sq_ft: z
    .number({ message: 'Square footage must be a number' })
    .int('Square footage must be a whole number')
    .min(1, 'Square footage must be at least 1'),
  status: z.enum(['vacant', 'occupied', 'maintenance']),
})

export type UnitFormValues = z.infer<typeof unitSchema>
