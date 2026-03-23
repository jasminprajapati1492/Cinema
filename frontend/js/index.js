/**
 * Index Page JavaScript - index.js
 * 
 * JS used ONLY for:
 * - Form submit handlers (login/signup)
 * - API calls via auth.js functions
 * - Redirect after successful auth
 * 
 * NO visibility control, NO navigation control
 */

document.addEventListener("DOMContentLoaded", function () {
    // Check if already logged in - redirect to appropriate page
    if (isAuthenticated()) {
        var user = getCurrentUser();
        if (user && user.role) {
            redirectByRole(user.role);
            return;
        }
    }

    // Get form elements
    var loginForm = document.getElementById("loginForm");
    var signupForm = document.getElementById("signupForm");
    var loginMessage = document.getElementById("loginMessage");
    var signupMessage = document.getElementById("signupMessage");
    var loadingOverlay = document.getElementById("loadingOverlay");

    // Attach login form submit handler
    if (loginForm) {
        loginForm.addEventListener("submit", handleLogin);
    }

    // Attach signup form submit handler
    if (signupForm) {
        signupForm.addEventListener("submit", handleSignup);
    }

    /**
     * Handle login form submission
     * WHY: Call backend API, store token, redirect based on role
     */
    async function handleLogin(event) {
        event.preventDefault();

        var email = document.getElementById("loginEmail").value;
        var password = document.getElementById("loginPassword").value;

        // Clear previous message
        setMessage(loginMessage, "", "");

        // Show loading
        loadingOverlay.classList.remove("hidden");

        try {
            var data = await login(email, password);

            // Show success message
            setMessage(loginMessage, "Login successful! Redirecting...", "success");

            // Redirect based on role
            setTimeout(function () {
                redirectByRole(data.role);
            }, 500);

        } catch (error) {
            loadingOverlay.classList.add("hidden");
            setMessage(loginMessage, error.message || "Login failed. Please check your credentials.", "error");
        }
    }

    /**
     * Handle signup form submission
     * WHY: Call backend API, store token, redirect based on role
     */
    async function handleSignup(event) {
        event.preventDefault();

        var name = document.getElementById("signupName").value;
        var email = document.getElementById("signupEmail").value;
        var password = document.getElementById("signupPassword").value;
        var role = document.getElementById("signupRole").value;

        // Clear previous message
        setMessage(signupMessage, "", "");

        // Show loading
        loadingOverlay.classList.remove("hidden");

        try {
            var data = await signup(email, password, name, role);

            // Show success message
            setMessage(signupMessage, "Account created! Redirecting...", "success");

            // Redirect based on role
            setTimeout(function () {
                redirectByRole(data.role);
            }, 500);

        } catch (error) {
            loadingOverlay.classList.add("hidden");
            setMessage(signupMessage, error.message || "Signup failed. Please try again.", "error");
        }
    }

    /**
     * Set form message (text content only)
     * WHY: Display success/error feedback without DOM restructuring
     */
    function setMessage(element, message, type) {
        if (!element) return;

        element.textContent = message;
        element.className = "form-message";

        if (type) {
            element.classList.add(type);
        }
    }
});
