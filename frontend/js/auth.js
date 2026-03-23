/**
 * Authentication Module - auth.js
 * 
 * JS used ONLY for:
 * - API calls to backend for login/signup
 * - Session management (localStorage)
 * - Helper functions for other JS files
 * 
 * NO DOM manipulation except toast notifications
 */

document.addEventListener("DOMContentLoaded", function () {
    // Initialize Supabase client for realtime features only
    // Auth is handled by our FastAPI backend
    if (typeof window.supabase !== 'undefined' && typeof CONFIG !== 'undefined') {
        window.supabaseClient = window.supabase.createClient(
            CONFIG.SUPABASE_URL,
            CONFIG.SUPABASE_ANON_KEY
        );
    }
});

/**
 * Sign up new user via FastAPI backend
 * WHY: Backend handles Supabase auth + profile creation atomically
 * 
 * @param {string} email 
 * @param {string} password 
 * @param {string} name 
 * @param {string} role - 'admin' or 'staff'
 * @returns {Promise<Object>}
 */
async function signup(email, password, name, role) {
    var response = await fetch(CONFIG.API_BASE_URL + "/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: password, name: name, role: role })
    });

    if (!response.ok) {
        var error = await response.json();
        throw new Error(error.detail || "Signup failed");
    }

    var data = await response.json();

    // Store auth data in localStorage
    localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN, data.access_token);
    localStorage.setItem(CONFIG.STORAGE_KEYS.USER_DATA, JSON.stringify({
        user_id: data.user_id,
        email: data.email,
        name: data.name,
        role: data.role
    }));

    return data;
}

/**
 * Login user via FastAPI backend
 * WHY: Backend validates credentials and returns JWT + role
 * 
 * @param {string} email 
 * @param {string} password 
 * @returns {Promise<Object>}
 */
async function login(email, password) {
    var response = await fetch(CONFIG.API_BASE_URL + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: password })
    });

    if (!response.ok) {
        var error = await response.json();
        throw new Error(error.detail || "Login failed");
    }

    var data = await response.json();

    // Store auth data in localStorage
    localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN, data.access_token);
    localStorage.setItem(CONFIG.STORAGE_KEYS.USER_DATA, JSON.stringify({
        user_id: data.user_id,
        email: data.email,
        name: data.name,
        role: data.role
    }));

    return data;
}

/**
 * Logout current user
 * WHY: Clear localStorage and redirect to login page
 */
function logout() {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(CONFIG.STORAGE_KEYS.USER_DATA);
    window.location.href = CONFIG.ROUTES.LOGIN;
}

/**
 * Get current user data from localStorage
 * WHY: Other scripts need user info (name, role, id)
 * 
 * @returns {Object|null}
 */
function getCurrentUser() {
    var userData = localStorage.getItem(CONFIG.STORAGE_KEYS.USER_DATA);
    return userData ? JSON.parse(userData) : null;
}

/**
 * Get auth token from localStorage
 * WHY: Needed for Authorization header in API calls
 * 
 * @returns {string|null}
 */
function getAuthToken() {
    return localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_TOKEN);
}

/**
 * Check if user is authenticated
 * WHY: Quick check before API calls or page protection
 * 
 * @returns {boolean}
 */
function isAuthenticated() {
    return !!getAuthToken();
}

/**
 * Redirect based on user role
 * WHY: After login/signup, send user to correct dashboard
 * 
 * @param {string} role 
 */
function redirectByRole(role) {
    if (role === "admin") {
        window.location.href = CONFIG.ROUTES.ADMIN;
    } else if (role === "staff") {
        window.location.href = CONFIG.ROUTES.STAFF;
    } else {
        logout();
    }
}

/**
 * Protect page - redirect to login if not authenticated
 * WHY: Called at top of admin.js and staff.js to guard pages
 * 
 * @param {string} requiredRole - Optional: 'admin' to require admin access
 */
function protectPage(requiredRole) {
    if (!isAuthenticated()) {
        window.location.href = CONFIG.ROUTES.LOGIN;
        return false;
    }

    var user = getCurrentUser();

    if (requiredRole && user.role !== requiredRole) {
        alert("Access denied. Insufficient permissions.");
        logout();
        return false;
    }

    return true;
}

/**
 * Make authenticated API request
 * WHY: Adds Authorization header automatically
 * 
 * @param {string} endpoint 
 * @param {Object} options 
 * @returns {Promise<Response>}
 */
async function authFetch(endpoint, options) {
    var token = getAuthToken();

    if (!token) {
        throw new Error("No authentication token found");
    }

    var headers = {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
    };

    if (options && options.headers) {
        Object.assign(headers, options.headers);
    }

    var fetchOptions = Object.assign({}, options, { headers: headers });

    var response = await fetch(CONFIG.API_BASE_URL + endpoint, fetchOptions);

    // If unauthorized, logout and redirect
    if (response.status === 401) {
        logout();
        throw new Error("Session expired. Please login again.");
    }

    return response;
}

/**
 * Display error message to user (toast notification)
 * WHY: Provide feedback without alert() popup
 * 
 * @param {string} message 
 */
function showError(message) {
    var errorDiv = document.createElement("div");
    errorDiv.textContent = message;
    errorDiv.style.cssText =
        "position: fixed; top: 20px; right: 20px; background: #ef476f; color: white; " +
        "padding: 1rem 1.5rem; border-radius: 0.5rem; box-shadow: 0 4px 16px rgba(0,0,0,0.4); " +
        "z-index: 10000; animation: slideIn 0.3s ease; max-width: 400px;";

    document.body.appendChild(errorDiv);

    setTimeout(function () {
        errorDiv.style.animation = "slideOut 0.3s ease";
        setTimeout(function () { errorDiv.remove(); }, 300);
    }, 4000);
}

/**
 * Display success message to user (toast notification)
 * WHY: Provide feedback without alert() popup
 * 
 * @param {string} message 
 */
function showSuccess(message) {
    var successDiv = document.createElement("div");
    successDiv.textContent = message;
    successDiv.style.cssText =
        "position: fixed; top: 20px; right: 20px; background: #06d6a0; color: white; " +
        "padding: 1rem 1.5rem; border-radius: 0.5rem; box-shadow: 0 4px 16px rgba(0,0,0,0.4); " +
        "z-index: 10000; animation: slideIn 0.3s ease; max-width: 400px;";

    document.body.appendChild(successDiv);

    setTimeout(function () {
        successDiv.style.animation = "slideOut 0.3s ease";
        setTimeout(function () { successDiv.remove(); }, 300);
    }, 3000);
}
