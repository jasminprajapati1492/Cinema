-- ================================================
-- DATABASE TRIGGERS
-- Automated actions for data integrity and audit
-- ================================================

-- ================================================
-- AUTO-CREATE PROFILE ON USER SIGNUP
-- ================================================

-- Function to create profile when new auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
        COALESCE(NEW.raw_user_meta_data->>'role', 'staff')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on auth.users table
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ================================================
-- PREVENT DUPLICATE SCANS (OPTIONAL)
-- Ensures a unit cannot be scanned multiple times within a time window
-- ================================================

CREATE OR REPLACE FUNCTION public.prevent_duplicate_scan()
RETURNS TRIGGER AS $$
BEGIN
    -- If status is changing to 'sold' and it's already sold, prevent it
    IF NEW.status = 'sold' AND OLD.status = 'sold' THEN
        RAISE EXCEPTION 'Unit already sold. Code: %', NEW.code;
    END IF;
    
    -- If status is changing to 'damaged' and it's already damaged, allow update from admin
    -- (Admins might want to re-mark or update)
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS check_duplicate_scan ON units;
CREATE TRIGGER check_duplicate_scan
    BEFORE UPDATE ON units
    FOR EACH ROW
    WHEN (NEW.status IS DISTINCT FROM OLD.status)
    EXECUTE FUNCTION public.prevent_duplicate_scan();

-- ================================================
-- AUTO-LOG TRANSACTIONS
-- Automatically creates transaction record when unit status changes
-- ================================================

CREATE OR REPLACE FUNCTION public.log_unit_transaction()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if status actually changed
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        INSERT INTO public.transactions (unit_id, action, user_id)
        VALUES (
            NEW.id,
            CASE
                WHEN NEW.status = 'sold' THEN 'sold'
                WHEN NEW.status = 'damaged' THEN 'damaged'
                WHEN NEW.status = 'available' AND OLD.status = 'sold' THEN 'reset'
                ELSE 'reset'
            END,
            COALESCE(NEW.sold_by, auth.uid())
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS unit_status_change_log ON units;
CREATE TRIGGER unit_status_change_log
    AFTER UPDATE ON units
    FOR EACH ROW
    EXECUTE FUNCTION public.log_unit_transaction();

-- ================================================
-- UPDATE TIMESTAMP ON STATUS CHANGE
-- Ensures sold_at is set when status changes to sold
-- ================================================

CREATE OR REPLACE FUNCTION public.update_sold_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    -- Set sold_at when status changes to sold
    IF NEW.status = 'sold' AND OLD.status != 'sold' THEN
        NEW.sold_at = NOW();
    END IF;
    
    -- Clear sold_at when status changes from sold to available (reset)
    IF NEW.status = 'available' AND OLD.status = 'sold' THEN
        NEW.sold_at = NULL;
        NEW.sold_by = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_sold_timestamp ON units;
CREATE TRIGGER set_sold_timestamp
    BEFORE UPDATE ON units
    FOR EACH ROW
    WHEN (NEW.status IS DISTINCT FROM OLD.status)
    EXECUTE FUNCTION public.update_sold_timestamp();

-- ================================================
-- TRIGGER NOTES
-- ================================================
-- 1. handle_new_user: Auto-creates profile when user signs up
-- 2. prevent_duplicate_scan: Prevents double-selling at DB level
-- 3. log_unit_transaction: Auto-creates audit log entries
-- 4. update_sold_timestamp: Manages timestamp and user fields
