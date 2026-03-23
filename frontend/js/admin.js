/**
 * Admin Panel JavaScript - admin.js
 * 
 * JS used ONLY for:
 * - API calls to FastAPI backend
 * - Realtime subscription via Supabase
 * - Updating text/numbers in DOM (never visibility or layout)
 * 
 * NO inline handlers, NO DOM restructuring
 */

document.addEventListener("DOMContentLoaded", function () {
    // Protect page - require admin role
    if (!protectPage("admin")) {
        return;
    }

    // Display admin name (text update only)
    var currentUser = getCurrentUser();
    var adminNameEl = document.getElementById("adminName");
    if (adminNameEl && currentUser) {
        adminNameEl.textContent = "Welcome, " + currentUser.name;
    }

    // State
    var currentBatchId = null;
    var realtimeChannel = null;

    // Get DOM elements (by ID, not inline)
    var itemForm = document.getElementById("itemForm");
    var batchForm = document.getElementById("batchForm");
    var resetForm = document.getElementById("resetForm");
    var damageForm = document.getElementById("damageForm");
    var logoutBtn = document.getElementById("logoutBtn");
    var loadingOverlay = document.getElementById("loadingOverlay");

    // Attach event listeners (ONE per element)
    if (itemForm) {
        itemForm.addEventListener("submit", handleCreateItem);
    }
    if (batchForm) {
        batchForm.addEventListener("submit", handleGenerateBatch);
    }
    if (resetForm) {
        resetForm.addEventListener("submit", handleResetUnit);
    }
    if (damageForm) {
        damageForm.addEventListener("submit", handleMarkDamaged);
    }
    if (logoutBtn) {
        logoutBtn.addEventListener("click", function (e) {
            e.preventDefault();
            logout();
        });
    }

    // Initial data load
    loadDashboard();
    loadItems();
    setupRealtime();

    // Auto-refresh every 30 seconds (backup, realtime is primary)
    setInterval(loadDashboard, 30000);

    /**
     * Load dashboard stats and recent activity
     * WHY: Populate stats cards and activity table with backend data
     */
    async function loadDashboard() {
        try {
            var response = await authFetch("/admin/dashboard");
            if (!response.ok) throw new Error("Failed to load dashboard");

            var data = await response.json();

            // Update stats (text content only)
            document.getElementById("statTotal").textContent = data.stats.total_units;
            document.getElementById("statAvailable").textContent = data.stats.available;
            document.getElementById("statSoldToday").textContent = data.stats.sold_today;
            document.getElementById("statDamaged").textContent = data.stats.damaged;

            // Update activity table (innerHTML for table rows)
            var activityTable = document.getElementById("activityTable");
            if (data.recent_activity.length === 0) {
                activityTable.innerHTML = '<tr><td colspan="5" class="text-center">No recent activity</td></tr>';
            } else {
                var rows = data.recent_activity.map(function (activity) {
                    var actionColor = activity.action === "sold" ? "var(--color-success)" :
                        activity.action === "damaged" ? "var(--color-error)" : "var(--color-warning)";
                    return '<tr>' +
                        '<td>' + escapeHtml(activity.staff_name) + '</td>' +
                        '<td>' + escapeHtml(activity.item_name) + '</td>' +
                        '<td><code>' + escapeHtml(activity.unit_code) + '</code></td>' +
                        '<td><span style="color: ' + actionColor + ';">' + activity.action.toUpperCase() + '</span></td>' +
                        '<td>' + new Date(activity.created_at).toLocaleString() + '</td>' +
                        '</tr>';
                });
                activityTable.innerHTML = rows.join("");
            }
        } catch (error) {
            console.error("Dashboard load error:", error);
        }
    }

    /**
     * Load all items and populate dropdown
     * WHY: Batch form needs item options, also show items list
     */
    async function loadItems() {
        try {
            var response = await authFetch("/admin/items");
            if (!response.ok) throw new Error("Failed to load items");

            var items = await response.json();

            // Update batch dropdown (text content)
            var batchItemSelect = document.getElementById("batchItem");
            if (items.length === 0) {
                batchItemSelect.innerHTML = '<option value="">No items - create one first</option>';
            } else {
                var options = items.map(function (item) {
                    return '<option value="' + item.id + '">' + escapeHtml(item.name) + ' (' + escapeHtml(item.prefix) + ')</option>';
                });
                batchItemSelect.innerHTML = options.join("");
            }

            // Update items list
            var itemsList = document.getElementById("itemsList");
            if (items.length === 0) {
                itemsList.innerHTML = '<p class="text-secondary">No items created yet</p>';
            } else {
                var listHtml = '<div style="max-height: 200px; overflow-y: auto;">';
                items.forEach(function (item) {
                    listHtml += '<div style="padding: 0.5rem; background: rgba(255,255,255,0.03); border-radius: 0.5rem; margin-bottom: 0.5rem; display: flex; justify-content: space-between;">' +
                        '<span><strong>' + escapeHtml(item.name) + '</strong> (' + escapeHtml(item.prefix) + ')</span>' +
                        '<span class="text-secondary" style="font-size: 0.85rem;">' + new Date(item.created_at).toLocaleDateString() + '</span>' +
                        '</div>';
                });
                listHtml += '</div>';
                itemsList.innerHTML = listHtml;
            }
        } catch (error) {
            console.error("Items load error:", error);
        }
    }

    /**
     * Handle create item form submission
     * WHY: Send item data to backend, refresh items list
     */
    async function handleCreateItem(event) {
        event.preventDefault();

        var nameInput = document.getElementById("itemName");
        var prefixInput = document.getElementById("itemPrefix");
        var messageEl = document.getElementById("itemMessage");
        var name = nameInput.value;
        var prefix = prefixInput.value.toUpperCase();

        setMessage(messageEl, "", "");
        loadingOverlay.classList.remove("hidden");

        try {
            var response = await authFetch("/admin/items", {
                method: "POST",
                body: JSON.stringify({ name: name, prefix: prefix })
            });

            if (!response.ok) {
                var error = await response.json();
                throw new Error(error.detail || "Failed to create item");
            }

            var item = await response.json();
            setMessage(messageEl, 'Item "' + item.name + '" created!', "success");

            // Reset form and reload items
            itemForm.reset();
            await loadItems();

        } catch (error) {
            setMessage(messageEl, error.message, "error");
        } finally {
            loadingOverlay.classList.add("hidden");
        }
    }

    /**
     * Handle generate batch form submission
     * WHY: Create batch of QR codes, show download button
     */
    async function handleGenerateBatch(event) {
        event.preventDefault();

        var itemId = document.getElementById("batchItem").value;
        var quantity = parseInt(document.getElementById("batchQuantity").value);
        var messageEl = document.getElementById("batchMessage");

        if (!itemId) {
            setMessage(messageEl, "Please select an item", "error");
            return;
        }

        setMessage(messageEl, "", "");
        loadingOverlay.classList.remove("hidden");

        try {
            var response = await authFetch("/admin/batches", {
                method: "POST",
                body: JSON.stringify({ item_id: itemId, quantity: quantity })
            });

            if (!response.ok) {
                var error = await response.json();
                throw new Error(error.detail || "Failed to generate batch");
            }

            var batch = await response.json();
            currentBatchId = batch.batch_id;

            setMessage(messageEl, "Generated " + batch.quantity + " QR codes!", "success");

            // Show download section
            var lastBatch = document.getElementById("lastBatch");
            var codesPreview = batch.codes.slice(0, 3).join(", ");
            if (batch.codes.length > 3) codesPreview += "...";

            lastBatch.innerHTML =
                '<div style="padding: 1rem; background: rgba(6, 214, 160, 0.1); border: 1px solid var(--color-success); border-radius: 0.5rem;">' +
                '<p class="text-success mb-1"><strong>Batch Created!</strong></p>' +
                '<p class="text-secondary" style="font-size: 0.9rem;">Codes: ' + escapeHtml(codesPreview) + '</p>' +
                '<button type="button" class="btn btn-success mt-1 btn-full" id="downloadPdfBtn">📄 Download PDF Labels</button>' +
                '</div>';

            // Attach download handler
            var downloadBtn = document.getElementById("downloadPdfBtn");
            if (downloadBtn) {
                downloadBtn.addEventListener("click", function () {
                    downloadPDF(currentBatchId);
                });
            }

            // Reset form and reload dashboard
            batchForm.reset();
            await loadDashboard();

        } catch (error) {
            setMessage(messageEl, error.message, "error");
        } finally {
            loadingOverlay.classList.add("hidden");
        }
    }

    /**
     * Download PDF labels for a batch
     * WHY: Generate and download printable QR labels
     */
    async function downloadPDF(batchId) {
        loadingOverlay.classList.remove("hidden");

        try {
            var token = getAuthToken();
            var response = await fetch(CONFIG.API_BASE_URL + "/admin/batches/" + batchId + "/pdf", {
                headers: { "Authorization": "Bearer " + token }
            });

            if (!response.ok) throw new Error("Failed to generate PDF");

            // Download PDF
            var blob = await response.blob();
            var url = window.URL.createObjectURL(blob);
            var a = document.createElement("a");
            a.href = url;
            a.download = "batch_" + batchId + "_labels.pdf";
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);

            showSuccess("PDF downloaded successfully!");

        } catch (error) {
            showError("Failed to download PDF");
        } finally {
            loadingOverlay.classList.add("hidden");
        }
    }

    /**
     * Handle reset unit form submission
     * WHY: Reset sold unit back to available
     */
    async function handleResetUnit(event) {
        event.preventDefault();

        var codeInput = document.getElementById("resetCode");
        var code = codeInput.value.trim();
        var messageEl = document.getElementById("actionMessage");

        if (!code) {
            setMessage(messageEl, "Please enter a unit code", "error");
            return;
        }

        if (!confirm("Reset unit " + code + " to available?")) {
            return;
        }

        setMessage(messageEl, "", "");
        loadingOverlay.classList.remove("hidden");

        try {
            var response = await authFetch("/admin/units/" + encodeURIComponent(code) + "/reset", {
                method: "POST"
            });

            if (!response.ok) {
                var error = await response.json();
                throw new Error(error.detail || "Failed to reset unit");
            }

            var result = await response.json();
            setMessage(messageEl, result.message, "success");
            codeInput.value = "";
            await loadDashboard();

        } catch (error) {
            setMessage(messageEl, error.message, "error");
        } finally {
            loadingOverlay.classList.add("hidden");
        }
    }

    /**
     * Handle mark damaged form submission
     * WHY: Mark unit as damaged so it can't be sold
     */
    async function handleMarkDamaged(event) {
        event.preventDefault();

        var codeInput = document.getElementById("damageCode");
        var code = codeInput.value.trim();
        var messageEl = document.getElementById("actionMessage");

        if (!code) {
            setMessage(messageEl, "Please enter a unit code", "error");
            return;
        }

        if (!confirm("Mark unit " + code + " as damaged?")) {
            return;
        }

        setMessage(messageEl, "", "");
        loadingOverlay.classList.remove("hidden");

        try {
            var response = await authFetch("/admin/units/" + encodeURIComponent(code) + "/damage", {
                method: "POST"
            });

            if (!response.ok) {
                var error = await response.json();
                throw new Error(error.detail || "Failed to mark as damaged");
            }

            var result = await response.json();
            setMessage(messageEl, result.message, "success");
            codeInput.value = "";
            await loadDashboard();

        } catch (error) {
            setMessage(messageEl, error.message, "error");
        } finally {
            loadingOverlay.classList.add("hidden");
        }
    }

    /**
     * Setup Supabase Realtime for live updates
     * WHY: Dashboard updates within 1-2 seconds when staff scans
     */
    function setupRealtime() {
        if (!window.supabaseClient) {
            console.warn("Supabase client not initialized, skipping realtime");
            return;
        }

        realtimeChannel = window.supabaseClient
            .channel("admin-dashboard")
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "units"
            }, function (payload) {
                console.log("Realtime update:", payload);
                loadDashboard();
            })
            .subscribe();
    }

    /**
     * Set form message (text content only)
     */
    function setMessage(element, message, type) {
        if (!element) return;
        element.textContent = message;
        element.className = "form-message";
        if (type) {
            element.classList.add(type);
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
        if (realtimeChannel) {
            realtimeChannel.unsubscribe();
        }
    });
});
