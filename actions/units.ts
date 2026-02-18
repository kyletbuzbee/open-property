'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { unitSchema, type UnitFormValues } from '@/lib/validations/unit'
import type { Unit } from '@/types/database.types'

// ─────────────────────────────────────────────
// CREATE: Add a new unit to a property
// ─────────────────────────────────────────────

/**
 * Creates a new unit linked to a property.
 * RLS ensures the landlord owns the target property.
 */
export async function createUnit(
  formData: UnitFormValues
): Promise<{ data: Unit | null; error: string | null }> {
  try {
    const supabase = await createClient()

    // Validate input
    const parsed = unitSchema.safeParse(formData)
    if (!parsed.success) {
      return {
        data: null,
        error: parsed.error.issues.map((e: { message: string }) => e.message).join(', '),
      }
    }

    const { data, error } = await supabase
      .from('units')
      .insert({
        property_id: parsed.data.property_id,
        unit_number: parsed.data.unit_number,
        bedrooms: parsed.data.bedrooms,
        bathrooms: parsed.data.bathrooms,
        sq_ft: parsed.data.sq_ft,
        status: parsed.data.status,
      })
      .select()
      .single()

    if (error) throw error

    revalidatePath('/dashboard/units')
    revalidatePath(`/dashboard/properties/${parsed.data.property_id}`)
    return { data, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create unit'
    return { data: null, error: message }
  }
}

// ─────────────────────────────────────────────
// UPDATE: Update an existing unit
// ─────────────────────────────────────────────

export async function updateUnit(
  unitId: string,
  formData: Partial<UnitFormValues>
): Promise<{ data: Unit | null; error: string | null }> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('units')
      .update(formData)
      .eq('id', unitId)
      .select()
      .single()

    if (error) throw error

    revalidatePath('/dashboard/units')
    if (data?.property_id) {
      revalidatePath(`/dashboard/properties/${data.property_id}`)
    }
    return { data, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update unit'
    return { data: null, error: message }
  }
}

// ─────────────────────────────────────────────
// DELETE: Remove a unit
// ─────────────────────────────────────────────

export async function deleteUnit(unitId: string): Promise<{
  error: string | null
}> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('units').delete().eq('id', unitId)

    if (error) throw error

    revalidatePath('/dashboard/units')
    return { error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete unit'
    return { error: message }
  }
}

// ─────────────────────────────────────────────
// READ: Get all units (for landlord/admin)
// ─────────────────────────────────────────────

export async function getUnits(): Promise<{
  data: (Unit & { property: { name: string } })[]
  error: string | null
}> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('units')
      .select(`
        *,
        property:properties (name)
      `)
      .order('unit_number', { ascending: true })

    if (error) throw error
    return { data: (data ?? []) as (Unit & { property: { name: string } })[], error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch units'
    return { data: [], error: message }
  }
}
