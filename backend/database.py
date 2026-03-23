"""
Database connection module for Supabase
Provides singleton client instance for backend operations
"""
import os
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Supabase configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")

# Validate configuration
if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
    raise ValueError("Missing required Supabase configuration in .env file")

# Create Supabase client with service role key (bypasses RLS)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

def get_supabase_client() -> Client:
    """
    Returns the Supabase client instance
    Uses service_role key for backend operations that bypass RLS
    """
    return supabase
