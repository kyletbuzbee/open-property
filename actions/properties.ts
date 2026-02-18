'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { Property, Unit, PropertyWithUnits } from '@/types/database.types'

// ─────────────────────────────────────────────
// Zod schemas
// ─────────────────────────────────────────────

const createPropertySchema = z.object({
  name: z.string().min(1, 'Property name is required'),
  address: z.string().min(1, 'Address is required'),
  image_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
})

// ─────────────────────────────────────────────
// READ: Fetch all properties for the current user
// ─────────────────────────────────────────────

/**
 * Returns all properties the current user is authorized to see.
 * RLS on the `properties` table handles the filtering:
 * - Admins see all
 * - Landlords see only their own
 * - Tenants see only the property they are leasing
 */
export async function getProperties(): Promise<{
  data: Property[]
  error: string | null
}> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return { data: data ?? [], error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch properties'
    return { data: [], error: message }
  }
}

/**
 * Returns a single property with all its units.
 */
export async function getPropertyWithUnits(propertyId: string): Promise<{
  data: PropertyWithUnits | null
  error: string | null
}> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('properties')
      .select(`
        *,
        units (*)
      `)
      .eq('id', propertyId)
      .single()

    if (error) throw error
    return { data: data as PropertyWithUnits, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch property'
    return { data: null, error: message }
  }
}

/**
 * Returns all units for a specific property.
 */
export async function getUnitsForProperty(propertyId: string): Promise<{
  data: Unit[]
  error: string | null
}> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('units')
      .select('*')
      .eq('property_id', propertyId)
      .order('unit_number', { ascending: true })

    if (error) throw error
    return { data: data ?? [], error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch units'
    return { data: [], error: message }
  }
}

// ─────────────────────────────────────────────
// CREATE: Add a new property
// ─────────────────────────────────────────────

export async function createProperty(formData: {
  name: string
  address: string
  image_url?: string
}): Promise<{ data: Property | null; error: string | null }> {
  try {
    const supabase = await createClient()

    // Validate input
    const parsed = createPropertySchema.safeParse(formData)
    if (!parsed.success) {
      return {
        data: null,
        error: parsed.error.issues.map((e: { message: string }) => e.message).join(', '),
      }
    }

    // Get the current authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return { data: null, error: 'You must be signed in to create a property' }
    }

    const { data, error } = await supabase
      .from('properties')
      .insert({
        owner_id: user.id,
        name: parsed.data.name,
        address: parsed.data.address,
        image_url: parsed.data.image_url || null,
      })
      .select()
      .single()

    if (error) throw error

    revalidatePath('/dashboard/properties')
    return { data, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create property'
    return { data: null, error: message }
  }
}

// ─────────────────────────────────────────────
// DELETE: Remove a property
// ─────────────────────────────────────────────

export async function deleteProperty(propertyId: string): Promise<{
  error: string | null
}> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('properties')
      .delete()
      .eq('id', propertyId)

    if (error) throw error

    revalidatePath('/dashboard/properties')
    return { error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete property'
    return { error: message }
  }
}
