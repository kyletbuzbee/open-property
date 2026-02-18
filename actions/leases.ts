'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { leaseSchema } from '@/lib/validations/lease'

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export interface VacantUnit {
  id: string
  unit_number: string
  properties: { name: string } | null
}

// ─────────────────────────────────────────────
// Queries
// ─────────────────────────────────────────────

/**
 * Returns all vacant units belonging to the current landlord/admin.
 * Used to populate the unit selector in the Create Lease form.
 */
export async function getVacantUnitsForSelect(): Promise<VacantUnit[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('units')
    .select('id, unit_number, properties(name)')
    .eq('status', 'vacant')
    .order('unit_number')

  // Supabase returns properties as an object (FK join to single row)
  return (data ?? []) as VacantUnit[]
}

// ─────────────────────────────────────────────
// Mutations
// ─────────────────────────────────────────────

/**
 * Creates a new lease record.
 *
 * Steps:
 * 1. Validate form data with Zod
 * 2. Look up the tenant by their email address (they must have an account)
 * 3. Insert the lease row (rent stored in cents)
 * 4. If status is 'active', mark the unit as 'occupied'
 */
export async function createLease(
  formData: unknown
): Promise<{ success?: true; error?: string }> {
  // 1. Validate
  const parsed = leaseSchema.safeParse(formData)
  if (!parsed.success) {
    return {
      error: parsed.error.issues.map((e) => e.message).join(', '),
    }
  }

  const {
    unit_id,
    tenant_email,
    start_date,
    end_date,
    rent_amount_dollars,
    status,
  } = parsed.data

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'You must be signed in to create a lease.' }

  // 2. Look up the tenant profile by email
  const { data: tenantProfile, error: tenantLookupError } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', tenant_email)
    .single()

  if (tenantLookupError || !tenantProfile) {
    return {
      error:
        'No account found with that email address. The tenant must sign up first.',
    }
  }

  // 3. Insert the lease (convert dollars → cents)
  const rentCents = Math.round(rent_amount_dollars * 100)

  const { error: insertError } = await supabase.from('leases').insert({
    unit_id,
    tenant_id: tenantProfile.id,
    start_date,
    end_date,
    rent_amount: rentCents,
    status,
  })

  if (insertError) {
    return { error: insertError.message }
  }

  // 4. If lease is active, mark the unit as occupied
  if (status === 'active') {
    await supabase
      .from('units')
      .update({ status: 'occupied' })
      .eq('id', unit_id)
  }

  revalidatePath('/dashboard/leases')
  revalidatePath('/dashboard/units')
  return { success: true }
}

/**
 * Updates a lease's status field.
 * Used by landlords/admins to activate, pend, or end leases.
 */
export async function updateLeaseStatus(
  leaseId: string,
  newStatus: 'active' | 'pending' | 'ended'
): Promise<{ success?: true; error?: string }> {
  if (!leaseId) return { error: 'Lease ID is required.' }

  const supabase = await createClient()

  const { error } = await supabase
    .from('leases')
    .update({ status: newStatus })
    .eq('id', leaseId)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/leases')
  return { success: true }
}
