/**
 * Staff Panel JavaScript - staff.js
 * 
 * JS used ONLY for:
 * - QR scanning (html5-qrcode library)
 * - API calls to backend
 * - Realtime subscription for stats updates
 * 
 * NO visibility control of core UI elements
 * Camera errors do NOT break page
 */

document.addEventListener("DOMContentLoaded", function () {
    // Protect page - require authentication
    if (!protectPage()) {
        return;
    }

    // Display staff name (text update only)
    var currentUser = getCurrentUser();
    var staffNameEl = document.getElementById("staffName");
    if (staffNameEl && currentUser) {
        staffNameEl.textContent = currentUser.name;
    }

    // Scanner state - prevents duplicate scans
    var html5QrcodeScanner = null;
    var isScanning = false;
    var isProcessingScan = false;  // Prevents duplicate API calls
    var realtimeChannel = null;

    // Get DOM elements
    var startScanBtn = document.getElementById("startScanBtn");
    var stopScanBtn = document.getElementById("stopScanBtn");
    var qrReader = document.getElementById("qr-reader");
    var scannerStatus = document.getElementById("scannerStatus");
    var logoutBtn = document.getElementById("logoutBtn");
    var loadingOverlay = document.getElementById("loadingOverlay");

    // Attach event listeners (ONE per element)
    if (startScanBtn) {
        startScanBtn.addEventListener("click", startScanner);
    }
    if (stopScanBtn) {
        stopScanBtn.addEventListener("click", stopScanner);
    }
    if (logoutBtn) {
        logoutBtn.addEventListener("click", function (e) {
            e.preventDefault();
            logout();
        });
    }

    // Initial data load
    loadStats();
    loadRecentScans();
    setupRealtime();

    // Auto-refresh stats every 30 seconds (backup)
    setInterval(loadStats, 30000);

    /**
     * Load staff statistics
     * WHY: Show personal stats (sold today, total sold, remaining)
     */
    async function loadStats() {
        try {
            var response = await authFetch("/staff/stats");
            if (!response.ok) throw new Error("Failed to load stats");

            var data = await response.json();

            // Update stats (text content only)
            document.getElementById("statSoldToday").textContent = data.sold_today;
            document.getElementById("statTotalSold").textContent = data.total_sold;
            document.getElementById("statRemaining").textContent = data.remaining_units;

        } catch (error) {
            console.error("Stats load error:", error);
        }
    }

    /**
     * Load recent scans by current staff
     * WHY: Show scan history in table
     */
    async function loadRecentScans() {
        try {
            var response = await authFetch("/staff/recent");
            if (!response.ok) throw new Error("Failed to load recent scans");

            var scans = await response.json();

            var table = document.getElementById("recentScansTable");

            if (scans.length === 0) {
                table.innerHTML = '<tr><td colspan="3" class="text-center">No scans yet</td></tr>';
            } else {
                var rows = scans.map(function (scan) {
                    return '<tr>' +
                        '<td>' + escapeHtml(scan.item_name) + '</td>' +
                        '<td><code>' + escapeHtml(scan.unit_code) + '</code></td>' +
                        '<td>' + new Date(scan.created_at).toLocaleString() + '</td>' +
                        '</tr>';
                });
                table.innerHTML = rows.join("");
            }
        } catch (error) {
            console.error("Recent scans load error:", error);
        }
    }

    /**
     * Start QR code scanner
     * WHY: Initialize camera and begin scanning
     * Camera errors are caught and shown as text message (never breaks UI)
     */
    function startScanner() {
        if (isScanning) return;

        // Show scanner container, update buttons
        qrReader.classList.remove("hidden");
        startScanBtn.classList.add("hidden");
        stopScanBtn.classList.remove("hidden");
        setStatus("Initializing camera...");

        // Defensive scanner init
        try {
            html5QrcodeScanner = new Html5Qrcode("qr-reader");

            var config = {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0
            };

            html5QrcodeScanner.start(
                { facingMode: "environment" },
                config,
                onScanSuccess,
                onScanFailure
            ).then(function () {
                isScanning = true;
                setStatus("Scanner active - point at QR code");
            }).catch(function (err) {
                console.error("Scanner start error:", err);
                setStatus("Camera error: " + err.message);
                resetScannerUI();
            });

        } catch (err) {
            console.error("Scanner init error:", err);
            setStatus("Failed to initialize scanner");
            resetScannerUI();
        }
    }

    /**
     * Stop QR code scanner
     * WHY: Release camera when done scanning
     */
    function stopScanner() {
        if (!html5QrcodeScanner) {
            resetScannerUI();
            return;
        }

        html5QrcodeScanner.stop().then(function () {
            resetScannerUI();
            setStatus("Scanner stopped");
        }).catch(function (err) {
            console.error("Scanner stop error:", err);
            resetScannerUI();
        });
    }

    /**
     * Reset scanner UI to initial state
     * WHY: Hide scanner, show start button
     */
    function resetScannerUI() {
        qrReader.classList.add("hidden");
        startScanBtn.classList.remove("hidden");
        stopScanBtn.classList.add("hidden");
        isScanning = false;
        isProcessingScan = false;
    }

    /**
     * Handle successful QR scan
     * WHY: One scan = one API call (prevents duplicates)
     */
    async function onScanSuccess(decodedText, decodedResult) {
        // Prevent duplicate processing
        if (!isScanning || isProcessingScan) return;
        isProcessingScan = true;

        // Stop scanner during processing
        stopScanner();

        console.log("Scanned:", decodedText);

        // Extract code from URL or use raw text
        var code;
        if (decodedText.includes("/scan/")) {
            code = decodedText.split("/scan/")[1];
        } else {
            code = decodedText;
        }

        // Process scan
        await processScan(code);
    }

    /**
     * Handle scan failure (not an error, just no QR detected)
     * WHY: Ignore - this fires continuously when no QR visible
     */
    function onScanFailure(error) {
        // Intentionally empty - no QR detected is normal
    }

    /**
     * Process scanned code
     * WHY: Send to backend, show feedback, update stats
     */
    async function processScan(code) {
        loadingOverlay.classList.remove("hidden");

        try {
            var response = await authFetch("/scan/" + encodeURIComponent(code), {
                method: "POST"
            });

            var data = await response.json();

            if (data.success) {
                showScanFeedback(true, "Sale Recorded!", data.item_name + " (" + code + ")");

                // Update stats and recent scans
                await loadStats();
                await loadRecentScans();

            } else {
                showScanFeedback(false, "Scan Failed", data.message);
            }

        } catch (error) {
            console.error("Scan processing error:", error);
            showScanFeedback(false, "Error", error.message || "Failed to process scan");

        } finally {
            loadingOverlay.classList.add("hidden");

            // Auto-restart scanner after 2 seconds
            setTimeout(function () {
                isProcessingScan = false;
                startScanner();
            }, 2000);
        }
    }

    /**
     * Show scan feedback overlay
     * WHY: Large visual feedback for success/error
     */
    function showScanFeedback(success, title, message) {
        var feedback = document.getElementById("scanFeedback");
        var feedbackTitle = document.getElementById("feedbackTitle");
        var feedbackMessage = document.getElementById("feedbackMessage");
        var feedbackIcon = feedback.querySelector(".feedback-icon");

        // Update content
        feedbackTitle.textContent = title;
        feedbackMessage.textContent = message;
        feedbackIcon.textContent = success ? "✓" : "✗";

        // Update style
        feedback.className = "scan-feedback " + (success ? "success" : "error");

        // Show
        feedback.classList.add("show");

        // Hide after 2 seconds
        setTimeout(function () {
            feedback.classList.remove("show");
        }, 2000);
    }

    /**
     * Setup Supabase Realtime for live updates
     * WHY: Stats update when others make changes
     */
    function setupRealtime() {
        if (!window.supabaseClient) {
            console.warn("Supabase client not initialized, skipping realtime");
            return;
        }

        realtimeChannel = window.supabaseClient
            .channel("staff-scanner")
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "units"
            }, function (payload) {
                console.log("Realtime update:", payload);
                loadStats();
            })
            .subscribe();
    }

    /**
     * Set scanner status message (text only)
     */
    function setStatus(message) {
        if (scannerStatus) {
            scannerStatus.textContent = message;
        }
    }

    /**
     * Escape HTML to prevent XSS
     */
    function escapeHtml(text) {
        if (!text) return "";
        var div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }

    // Cleanup on page unload
    window.addEventListener("beforeunload", function () {
        if (html5QrcodeScanner && isScanning) {
            html5QrcodeScanner.stop();
        }
        if (realtimeChannel) {
            realtimeChannel.unsubscribe();
        }
    });
});
