/**
 * Configuration constants for Cinema QR Inventory System
 * IMPORTANT: Update these values for production deployment
 */

const CONFIG = {
    // Supabase Configuration
    SUPABASE_URL: 'https://ikdhxdddklkhktnkddwr.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlrZGh4ZGRka2xraGt0bmtkZHdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgyMjYwODcsImV4cCI6MjA4MzgwMjA4N30.fdUZDQouWBYCOMOvH3mXNuh2cv-OKS-1qEqXKk_6jtw',
    
    // Backend API Configuration
    API_BASE_URL: 'http://localhost:8000',
    
    // Frontend URLs
    FRONTEND_URL: 'http://localhost:5500',
    
    // Local Storage Keys
    STORAGE_KEYS: {
        AUTH_TOKEN: 'cinema_auth_token',
        USER_DATA: 'cinema_user_data'
    },
    
    // Routes
    ROUTES: {
        LOGIN: 'index.html',
        ADMIN: 'admin.html',
        STAFF: 'staff.html'
    }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
