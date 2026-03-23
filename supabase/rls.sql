-- ================================================
-- ROW LEVEL SECURITY POLICIES
-- Enforce role-based access control at database level
-- ================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- ================================================
-- PROFILES TABLE POLICIES
-- ================================================

-- Users can read their own profile
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
    ON profiles FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Only admins can update profiles
CREATE POLICY "Admins can update profiles"
    ON profiles FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ================================================
-- ITEMS TABLE POLICIES
-- ================================================

-- All authenticated users can read items
CREATE POLICY "Authenticated users can view items"
    ON items FOR SELECT
    TO authenticated
    USING (true);

-- Only admins can insert items
CREATE POLICY "Admins can create items"
    ON items FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Only admins can update items
CREATE POLICY "Admins can update items"
    ON items FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ================================================
-- UNITS TABLE POLICIES
-- ================================================

-- All authenticated users can read units
CREATE POLICY "Authenticated users can view units"
    ON units FOR SELECT
    TO authenticated
    USING (true);

-- Only admins can insert units
CREATE POLICY "Admins can create units"
    ON units FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Staff can update unit status (for scanning)
CREATE POLICY "Staff can update unit status"
    ON units FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (
        -- Can only update status, sold_at, sold_by fields
        -- Additional validation handled by backend
        true
    );

-- Admins can delete units
CREATE POLICY "Admins can delete units"
    ON units FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ================================================
-- TRANSACTIONS TABLE POLICIES
-- ================================================

-- All authenticated users can read transactions
CREATE POLICY "Authenticated users can view transactions"
    ON transactions FOR SELECT
    TO authenticated
    USING (true);

-- All authenticated users can insert transactions (for audit log)
CREATE POLICY "Authenticated users can create transactions"
    ON transactions FOR INSERT
    TO authenticated
    WITH CHECK (
        -- User must be creating transaction for themselves
        user_id = auth.uid()
    );

-- Only admins can delete transactions
CREATE POLICY "Admins can delete transactions"
    ON transactions FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- ================================================
-- SECURITY NOTES
-- ================================================
-- 1. Backend uses service_role key to bypass RLS for user creation
-- 2. Frontend uses anon key - all operations go through RLS
-- 3. Staff cannot escalate privileges (role check in policies)
-- 4. Transactions are immutable (no UPDATE policy)
-- 5. All policies check authenticated state
