-- ================================================
-- CINEMA QR INVENTORY TRACKING SYSTEM
-- Database Schema for Supabase (PostgreSQL)
-- ================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================
-- TABLE: profiles
-- Stores user profile information linked to Supabase Auth
-- ================================================
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'staff')),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster role-based queries
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON profiles(active);

-- ================================================
-- TABLE: items
-- Stores inventory item types (Popcorn, Nachos, etc.)
-- ================================================
CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    prefix TEXT NOT NULL UNIQUE,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for prefix lookups
CREATE INDEX IF NOT EXISTS idx_items_prefix ON items(prefix);
CREATE INDEX IF NOT EXISTS idx_items_active ON items(active);

-- ================================================
-- TABLE: units
-- Individual trackable inventory units with QR codes
-- ================================================
CREATE TABLE IF NOT EXISTS units (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('available', 'sold', 'damaged')),
    sold_at TIMESTAMP WITH TIME ZONE,
    sold_by UUID REFERENCES profiles(id),
    batch_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_units_code ON units(code);
CREATE INDEX IF NOT EXISTS idx_units_status ON units(status);
CREATE INDEX IF NOT EXISTS idx_units_item_id ON units(item_id);
CREATE INDEX IF NOT EXISTS idx_units_batch_id ON units(batch_id);
CREATE INDEX IF NOT EXISTS idx_units_sold_at ON units(sold_at);

-- ================================================
-- TABLE: transactions
-- Audit log of all unit state changes
-- ================================================
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    unit_id UUID NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('sold', 'reset', 'damaged')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL REFERENCES profiles(id)
);

-- Indexes for audit queries
CREATE INDEX IF NOT EXISTS idx_transactions_unit_id ON transactions(unit_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_action ON transactions(action);

-- ================================================
-- COMMENTS FOR DOCUMENTATION
-- ================================================
COMMENT ON TABLE profiles IS 'User profiles linked to Supabase Auth with role-based access';
COMMENT ON TABLE items IS 'Inventory item types (e.g., Popcorn Tub, Nachos Box)';
COMMENT ON TABLE units IS 'Individual trackable units with unique QR codes';
COMMENT ON TABLE transactions IS 'Audit log of all inventory state changes';

COMMENT ON COLUMN units.code IS 'Unique QR code (e.g., POP-001, NAC-042)';
COMMENT ON COLUMN units.status IS 'Current unit status: available, sold, or damaged';
COMMENT ON COLUMN units.batch_id IS 'Groups units generated together for tracking';
