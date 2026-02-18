-- ============================================================
-- OpenProperty: Row Level Security Policies
-- ============================================================

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER FUNCTION: Get current user role
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- POLICIES: profiles
-- ============================================================

-- Admins can view all profiles
CREATE POLICY "admin_view_all_profiles"
  ON profiles FOR SELECT
  USING (public.get_current_user_role() = 'admin');

-- Users can view and update their own profile
CREATE POLICY "users_view_own_profile"
  ON profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "users_update_own_profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Any authenticated user can insert their own profile (handled by trigger, but needed for safety)
CREATE POLICY "users_insert_own_profile"
  ON profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- ============================================================
-- POLICIES: properties
-- ============================================================

-- Admins can do everything with properties
CREATE POLICY "admin_all_properties"
  ON properties FOR ALL
  USING (public.get_current_user_role() = 'admin');

-- Landlords can view, insert, update, delete their own properties
CREATE POLICY "landlords_select_own_properties"
  ON properties FOR SELECT
  USING (owner_id = auth.uid());

CREATE POLICY "landlords_insert_own_properties"
  ON properties FOR INSERT
  WITH CHECK (owner_id = auth.uid() AND public.get_current_user_role() = 'landlord');

CREATE POLICY "landlords_update_own_properties"
  ON properties FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "landlords_delete_own_properties"
  ON properties FOR DELETE
  USING (owner_id = auth.uid());

-- Tenants can view the property they are leasing (via lease -> unit -> property)
CREATE POLICY "tenants_view_leased_property"
  ON properties FOR SELECT
  USING (
    public.get_current_user_role() = 'tenant'
    AND id IN (
      SELECT u.property_id
      FROM units u
      INNER JOIN leases l ON l.unit_id = u.id
      WHERE l.tenant_id = auth.uid()
        AND l.status = 'active'
    )
  );

-- ============================================================
-- POLICIES: units
-- ============================================================

-- Admins can do everything with units
CREATE POLICY "admin_all_units"
  ON units FOR ALL
  USING (public.get_current_user_role() = 'admin');

-- Landlords can view/manage units belonging to their properties
CREATE POLICY "landlords_select_own_units"
  ON units FOR SELECT
  USING (
    property_id IN (
      SELECT id FROM properties WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "landlords_insert_own_units"
  ON units FOR INSERT
  WITH CHECK (
    public.get_current_user_role() = 'landlord'
    AND property_id IN (
      SELECT id FROM properties WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "landlords_update_own_units"
  ON units FOR UPDATE
  USING (
    property_id IN (
      SELECT id FROM properties WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "landlords_delete_own_units"
  ON units FOR DELETE
  USING (
    property_id IN (
      SELECT id FROM properties WHERE owner_id = auth.uid()
    )
  );

-- Tenants can view their own unit
CREATE POLICY "tenants_view_own_unit"
  ON units FOR SELECT
  USING (
    public.get_current_user_role() = 'tenant'
    AND id IN (
      SELECT unit_id FROM leases
      WHERE tenant_id = auth.uid()
        AND status = 'active'
    )
  );

-- ============================================================
-- POLICIES: leases
-- ============================================================

-- Admins can do everything
CREATE POLICY "admin_all_leases"
  ON leases FOR ALL
  USING (public.get_current_user_role() = 'admin');

-- Landlords can view/manage leases for units in their properties
CREATE POLICY "landlords_select_own_leases"
  ON leases FOR SELECT
  USING (
    unit_id IN (
      SELECT u.id FROM units u
      INNER JOIN properties p ON p.id = u.property_id
      WHERE p.owner_id = auth.uid()
    )
  );

CREATE POLICY "landlords_insert_own_leases"
  ON leases FOR INSERT
  WITH CHECK (
    public.get_current_user_role() = 'landlord'
    AND unit_id IN (
      SELECT u.id FROM units u
      INNER JOIN properties p ON p.id = u.property_id
      WHERE p.owner_id = auth.uid()
    )
  );

CREATE POLICY "landlords_update_own_leases"
  ON leases FOR UPDATE
  USING (
    unit_id IN (
      SELECT u.id FROM units u
      INNER JOIN properties p ON p.id = u.property_id
      WHERE p.owner_id = auth.uid()
    )
  );

-- Tenants can view their own leases only
CREATE POLICY "tenants_view_own_leases"
  ON leases FOR SELECT
  USING (
    public.get_current_user_role() = 'tenant'
    AND tenant_id = auth.uid()
  );

-- ============================================================
-- POLICIES: maintenance_tickets
-- ============================================================

-- Admins can do everything
CREATE POLICY "admin_all_tickets"
  ON maintenance_tickets FOR ALL
  USING (public.get_current_user_role() = 'admin');

-- Landlords can view and update tickets for their properties
CREATE POLICY "landlords_select_own_tickets"
  ON maintenance_tickets FOR SELECT
  USING (
    unit_id IN (
      SELECT u.id FROM units u
      INNER JOIN properties p ON p.id = u.property_id
      WHERE p.owner_id = auth.uid()
    )
  );

CREATE POLICY "landlords_update_own_tickets"
  ON maintenance_tickets FOR UPDATE
  USING (
    unit_id IN (
      SELECT u.id FROM units u
      INNER JOIN properties p ON p.id = u.property_id
      WHERE p.owner_id = auth.uid()
    )
  );

-- Tenants can view and create their own tickets
CREATE POLICY "tenants_view_own_tickets"
  ON maintenance_tickets FOR SELECT
  USING (
    public.get_current_user_role() = 'tenant'
    AND tenant_id = auth.uid()
  );

CREATE POLICY "tenants_insert_own_tickets"
  ON maintenance_tickets FOR INSERT
  WITH CHECK (
    public.get_current_user_role() = 'tenant'
    AND tenant_id = auth.uid()
  );

-- ============================================================
-- POLICIES: payments
-- ============================================================

-- Admins can do everything
CREATE POLICY "admin_all_payments"
  ON payments FOR ALL
  USING (public.get_current_user_role() = 'admin');

-- Landlords can view payments for their leases
CREATE POLICY "landlords_view_own_payments"
  ON payments FOR SELECT
  USING (
    lease_id IN (
      SELECT l.id FROM leases l
      INNER JOIN units u ON u.id = l.unit_id
      INNER JOIN properties p ON p.id = u.property_id
      WHERE p.owner_id = auth.uid()
    )
  );

-- Tenants can view their own payments
CREATE POLICY "tenants_view_own_payments"
  ON payments FOR SELECT
  USING (
    public.get_current_user_role() = 'tenant'
    AND lease_id IN (
      SELECT id FROM leases WHERE tenant_id = auth.uid()
    )
  );

-- Tenants can insert payments (paying rent)
CREATE POLICY "tenants_insert_own_payments"
  ON payments FOR INSERT
  WITH CHECK (
    public.get_current_user_role() = 'tenant'
    AND lease_id IN (
      SELECT id FROM leases WHERE tenant_id = auth.uid()
    )
  );
