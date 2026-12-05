
/* ==========================================
   FINANCEFLOW - COMPLETE APP JAVASCRIPT
========================================== */

const $ = (selector) => document.querySelector(selector);

const form = $("#transection");
const amountInput = $("#amount");
const categoryInput = $("#category");
const dateInput = $("#date");
const paymentInput = $("#payment-method");
const descriptionInput = $("#description");

const addButton = $("#add-transection");
const cancelEditButton = $("#cancel-edit");
const transactionList = $("#list");

const totalIncome = $("#total-income");
const totalExpense = $("#total-expense");
const netBalance = $("#net-balance");
const savingsRate = $("#savings-rate");

const searchInput = $("#search");
const filterType = $("#filter-type");
const filterCategory = $("#filter-category");
const filterMonth = $("#filter-month");
const sortSelect = $("#sort");

const chartContainer = $("#chart");
const chartType = $("#chart-type");

const budgetProgress = $("#budget-progress");
const budgetSpent = $("#budget-spent");
const budgetLimit = $("#budget-limit");
const budgetMessage = $("#budget-message");
const setBudgetButton = $("#set-budget");

const exportButton = $("#export-csv");
const emptyState = $("#empty-state");
const themeToggle = $("#theme-toggle");

const incomeCategories = [
    "Salary",
    "Freelance",
    "Business",
    "Investment",
    "Other Income"
];

const expenseCategories = [
    "Food",
    "Transport",
    "Shopping",
    "Bills",
    "Entertainment",
    "Health",
    "Education",
    "Rent",
    "Other"
];

let transactions = loadJSON("transactions", []);
let monthlyBudget = Number(localStorage.getItem("monthlyBudget")) || 0;
let editingId = null;
let transactionType = null;
let modalCallback = null;
let toastTimer = null;

/* ==========================================
   STORAGE
========================================== */

function loadJSON(key, fallback) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(fallback) && !Array.isArray(data)
            ? fallback
            : data ?? fallback;
    } catch {
        return fallback;
    }
}

function saveTransactions() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

function saveBudget() {
    localStorage.setItem("monthlyBudget", String(monthlyBudget));
}

/* ==========================================
   HELPERS
========================================== */

function currency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
}

function today() {
    const d = new Date();
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function monthKey(date) {
    return String(date || "").slice(0, 7);
}

function getTransactionType(item) {
    if (item.type === "income" || item.type === "expense") {
        return item.type;
    }

    // Backward compatibility for old saved transactions
    return incomeCategories.some(
        category => category.toLowerCase() ===
            String(item.category).toLowerCase()
    ) ? "income" : "expense";
}

function getCurrentMonthTransactions() {
    const month = today().slice(0, 7);

    return transactions.filter(item => monthKey(item.date) === month);
}

/* ==========================================
   TOAST
========================================== */

function showToast(message) {
    const toast = $("#app-toast");
    const messageElement = $("#toast-message");

    if (!toast) return;

    if (messageElement) {
        messageElement.textContent = message;
    } else {
        toast.textContent = message;
    }

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

/* ==========================================
   CUSTOM CONFIRM MODAL
========================================== */

function showConfirm(title, message, callback) {
    const modal = $("#app-modal");

    if (!modal) {
        if (confirm(message)) callback?.();
        return;
    }

    $("#modal-title").textContent = title;
    $("#modal-message").textContent = message;

    modalCallback = callback;
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
}

function closeConfirm() {
    const modal = $("#app-modal");

    modal?.classList.remove("active");
    modal?.setAttribute("aria-hidden", "true");

    modalCallback = null;
}

$("#modal-cancel")?.addEventListener("click", closeConfirm);

$("#modal-confirm")?.addEventListener("click", () => {
    const callback = modalCallback;
    closeConfirm();
    callback?.();
});

$("#app-modal")?.addEventListener("click", event => {
    if (event.target.id === "app-modal") closeConfirm();
});

/* ==========================================
   INCOME / EXPENSE SELECTOR
========================================== */

// Add a transaction type selector to the existing form.
const categoryGroup = categoryInput?.closest(".form-group");

let typeInput = $("#transaction-type");

if (categoryGroup && !typeInput) {
    const typeGroup = document.createElement("div");
    typeGroup.className = "form-group";
    typeGroup.innerHTML = `
        <label for="transaction-type">Transaction Type</label>
        <select id="transaction-type" required>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
        </select>
    `;

    categoryGroup.parentElement.insertBefore(typeGroup, categoryGroup);
    typeInput = $("#transaction-type");
}

function populateCategories(type, selected = "") {
    if (!categoryInput) return;

    const categories = type === "income"
        ? incomeCategories
        : expenseCategories;

    categoryInput.innerHTML = `
        <option value="">Select category</option>
        ${categories.map(category =>
            `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
        ).join("")}
    `;

    if (selected && categories.includes(selected)) {
        categoryInput.value = selected;
    }
}

typeInput?.addEventListener("change", () => {
    populateCategories(typeInput.value);
});

populateCategories(typeInput?.value || "expense");

/* ==========================================
   FORM SUBMIT - ADD / UPDATE
========================================== */

form?.addEventListener("submit", event => {
    event.preventDefault();

    const amount = Number(amountInput.value);
    const type = typeInput?.value || "expense";
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!Number.isFinite(amount) || amount <= 0) {
        showToast("Please enter a valid amount.");
        amountInput.focus();
        return;
    }

    if (!category || !date) {
        showToast("Please complete all required fields.");
        return;
    }

    const transaction = {
        id: editingId || (
            crypto.randomUUID?.() || Date.now().toString()
        ),
        amount,
        type,
        category,
        date,
        payment: paymentInput?.value || "Cash",
        description: descriptionInput?.value.trim() || ""
    };

    if (editingId) {
        transactions = transactions.map(item =>
            String(item.id) === String(editingId)
                ? transaction
                : item
        );

        showToast("Transaction updated successfully.");
    } else {
        transactions.push(transaction);
        showToast("Transaction added successfully.");
    }

    saveTransactions();
    resetForm();
    renderApp();
});

function resetForm() {
    form?.reset();

    editingId = null;

    if (typeInput) {
        typeInput.value = "expense";
        populateCategories("expense");
    }

    if (dateInput) dateInput.value = today();

    if (addButton) addButton.textContent = "+ Add Transaction";

    cancelEditButton?.classList.add("hidden");
}

cancelEditButton?.addEventListener("click", resetForm);

/* ==========================================
   EDIT TRANSACTION
========================================== */

function editTransaction(id) {
    const item = transactions.find(
        transaction => String(transaction.id) === String(id)
    );

    if (!item) return;

    editingId = item.id;

    const type = getTransactionType(item);

    if (typeInput) {
        typeInput.value = type;
    }

    populateCategories(type, item.category);

    amountInput.value = item.amount;
    dateInput.value = item.date;
    paymentInput.value = item.payment || "Cash";
    descriptionInput.value = item.description || "";

    addButton.textContent = "Update Transaction";
    cancelEditButton?.classList.remove("hidden");

    $("#transaction-form-section")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* ==========================================
   DELETE TRANSACTION
========================================== */

function deleteTransaction(id) {
    showConfirm(
        "Delete Transaction",
        "Are you sure you want to permanently delete this transaction?",
        () => {
            transactions = transactions.filter(
                item => String(item.id) !== String(id)
            );

            saveTransactions();
            renderApp();
            showToast("Transaction deleted.");
        }
    );
}

/* ==========================================
   FILTER CATEGORY OPTIONS
========================================== */

function populateFilterCategories() {
    if (!filterCategory) return;

    const selected = filterCategory.value;

    const categories = [...new Set(
        transactions.map(item => item.category).filter(Boolean)
    )].sort();

    filterCategory.innerHTML = `
        <option value="all">All Categories</option>
        ${categories.map(category =>
            `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
        ).join("")}
    `;

    if (categories.includes(selected)) {
        filterCategory.value = selected;
    }
}

/* ==========================================
   FILTER + SORT
========================================== */

function getFilteredTransactions() {
    let result = [...transactions];

    const search = searchInput?.value.toLowerCase().trim() || "";
    const type = filterType?.value || "all";
    const category = filterCategory?.value || "all";
    const month = filterMonth?.value || "";
    const sort = sortSelect?.value || "newest";

    if (search) {
        result = result.filter(item =>
            [
                item.category,
                item.description,
                item.payment,
                getTransactionType(item)
            ].join(" ").toLowerCase().includes(search)
        );
    }

    if (type !== "all") {
        result = result.filter(
            item => getTransactionType(item) === type
        );
    }

    if (category !== "all") {
        result = result.filter(item => item.category === category);
    }

    if (month) {
        result = result.filter(item => monthKey(item.date) === month);
    }

    if (sort === "newest") {
        result.sort((a, b) => b.date.localeCompare(a.date));
    } else if (sort === "oldest") {
        result.sort((a, b) => a.date.localeCompare(b.date));
    } else if (sort === "high") {
        result.sort((a, b) => b.amount - a.amount);
    } else if (sort === "low") {
        result.sort((a, b) => a.amount - b.amount);
    }

    return result;
}

/* ==========================================
   TRANSACTION TABLE
========================================== */

function renderTransactions() {
    if (!transactionList) return;

    const result = getFilteredTransactions();

    transactionList.innerHTML = "";

    if (emptyState) {
        emptyState.style.display = result.length ? "none" : "block";
    }

    result.forEach(item => {
        const type = getTransactionType(item);
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <strong>${escapeHTML(item.description || item.category)}</strong>
                <small class="transaction-subtitle">${escapeHTML(item.description ? item.category : type)}</small>
            </td>
            <td>${escapeHTML(item.category)}</td>
            <td>${escapeHTML(item.date)}</td>
            <td>${escapeHTML(item.payment || "Cash")}</td>
            <td class="${type === "income" ? "income-text" : "expense-text"}">
                ${type === "income" ? "+" : "-"}${currency(item.amount)}
            </td>
            <td>
                <div class="action-buttons">
                    <button type="button" data-action="edit" data-id="${escapeHTML(item.id)}" aria-label="Edit">✏️</button>
                    <button type="button" data-action="delete" data-id="${escapeHTML(item.id)}" aria-label="Delete">🗑️</button>
                </div>
            </td>
        `;

        transactionList.appendChild(row);
    });
}

transactionList?.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    if (button.dataset.action === "edit") {
        editTransaction(button.dataset.id);
    }

    if (button.dataset.action === "delete") {
        deleteTransaction(button.dataset.id);
    }
});

/* ==========================================
   DASHBOARD SUMMARY
========================================== */

function renderSummary() {
    const income = transactions
        .filter(item => getTransactionType(item) === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expense = transactions
        .filter(item => getTransactionType(item) === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const balance = income - expense;
    const rate = income > 0 ? (balance / income) * 100 : 0;

    if (totalIncome) totalIncome.textContent = currency(income);
    if (totalExpense) totalExpense.textContent = currency(expense);
    if (netBalance) netBalance.textContent = currency(balance);

    if (savingsRate) {
        savingsRate.textContent = `${rate.toFixed(1)}%`;
    }

    const insight = $("#financial-insight");

    if (insight) {
        if (!transactions.length) {
            insight.textContent =
                "Add your transactions to start understanding your spending habits.";
        } else if (balance < 0) {
            insight.textContent =
                "Your expenses are currently higher than your income. Review your spending.";
        } else if (income === 0) {
            insight.textContent =
                "Add your income to get a clearer picture of your savings.";
        } else {
            insight.textContent =
                `You have saved ${currency(balance)} from your recorded income. Keep tracking your progress!`;
        }
    }
}

/* ==========================================
   MONTHLY BUDGET + MODAL
========================================== */

function renderBudget() {
    const monthTransactions = getCurrentMonthTransactions();

    const spent = monthTransactions
        .filter(item => getTransactionType(item) === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const percent = monthlyBudget > 0
        ? (spent / monthlyBudget) * 100
        : 0;

    if (budgetSpent) budgetSpent.textContent = currency(spent);
    if (budgetLimit) budgetLimit.textContent = currency(monthlyBudget);

    if (budgetProgress) {
        budgetProgress.style.width = `${Math.min(percent, 100)}%`;
        budgetProgress.style.background =
            percent >= 100 ? "#e05252" :
            percent >= 80 ? "#e6a23c" :
            "#16a36a";
    }

    if (budgetMessage) {
        if (!monthlyBudget) {
            budgetMessage.textContent =
                "Set a budget to start tracking your spending.";
        } else if (spent > monthlyBudget) {
            budgetMessage.textContent =
                `You exceeded your budget by ${currency(spent - monthlyBudget)}.`;
        } else {
            budgetMessage.textContent =
                `${currency(monthlyBudget - spent)} remaining this month.`;
        }
    }
}

function openBudgetModal() {
    const modal = $("#budget-modal");
    const input = $("#budget-input");

    if (!modal || !input) return;

    input.value = monthlyBudget || "";
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
    input.focus();
}

function closeBudgetModal() {
    const modal = $("#budget-modal");
    modal?.classList.remove("active");
    modal?.setAttribute("aria-hidden", "true");
}

setBudgetButton?.addEventListener("click", openBudgetModal);
$("#budget-cancel")?.addEventListener("click", closeBudgetModal);

const budgetSaveButton = $("#budget-save");

budgetSaveButton?.addEventListener("click", function (event) {
    event.preventDefault();

    const input = $("#budget-input");

    if (!input || input.value.trim() === "") {
        showToast("Please enter your monthly budget.");
        return;
    }

    const value = Number(input.value);

    if (!Number.isFinite(value) || value <= 0) {
        showToast("Please enter a valid budget amount.");
        return;
    }

    try {
        localStorage.setItem("monthlyBudget", String(value));

        monthlyBudget = value;

        closeBudgetModal();
        renderBudget();

        showToast("Budget saved successfully!");
    } catch (error) {
        console.error(error);
        showToast("Budget could not be saved.");
    }
});


$("#budget-modal")?.addEventListener("click", event => {
    if (event.target.id === "budget-modal") closeBudgetModal();
});

/* ==========================================
   ANALYTICS CHART
========================================== */

const chartColors = [
    "#16a36a", "#4388d6", "#e6a23c", "#d66b8b",
    "#8c75d8", "#40a7b5", "#e07843", "#7eaa64",
    "#a58b62"
];

function renderChart() {
    if (!chartContainer) return;

    const expenses = transactions.filter(
        item => getTransactionType(item) === "expense"
    );

    const totals = {};

    expenses.forEach(item => {
        totals[item.category] =
            (totals[item.category] || 0) + Number(item.amount);
    });

    const entries = Object.entries(totals)
        .sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
        chartContainer.innerHTML = `
            <p class="chart-empty">
                Add expenses to see your analytics.
            </p>
        `;
        return;
    }

    const total = entries.reduce((sum, item) => sum + item[1], 0);

    if (chartType?.value === "pie") {
        let current = 0;

        const gradient = entries.map((item, index) => {
            const start = current;
            current += (item[1] / total) * 100;

            return `${chartColors[index % chartColors.length]} ${start}% ${current}%`;
        }).join(", ");

        chartContainer.innerHTML = `
            <div class="pie-chart-layout">
                <div class="pie-chart" style="background:conic-gradient(${gradient})">
                    <div class="pie-chart-center">
                        <strong>${currency(total)}</strong>
                        <span>Total spent</span>
                    </div>
                </div>
                <div class="chart-legend">
                    ${entries.map((item, index) => `
                        <div class="legend-item">
                            <span class="legend-dot" style="background:${chartColors[index % chartColors.length]}"></span>
                            <span>${escapeHTML(item[0])}</span>
                            <strong>${((item[1] / total) * 100).toFixed(1)}%</strong>
                        </div>
                    `).join("")}
                </div>
            </div>
        `;

        return;
    }

    const maximum = Math.max(...entries.map(item => item[1]));

    chartContainer.innerHTML = `
        <div class="bar-chart-list">
            ${entries.map((item, index) => `
                <div class="bar-chart-item">
                    <div class="bar-chart-label">
                        <span>${escapeHTML(item[0])}</span>
                        <strong>${currency(item[1])}</strong>
                    </div>
                    <div class="bar-track">
                        <div class="bar-fill"
                            style="width:${(item[1] / maximum) * 100}%;background:${chartColors[index % chartColors.length]}">
                        </div>
                    </div>
                </div>
            `).join("")}
        </div>
    `;
}

/* ==========================================
   CSV EXPORT
========================================== */

exportButton?.addEventListener("click", () => {
    if (!transactions.length) {
        showToast("There are no transactions to export.");
        return;
    }

    const headers = [
        "Date", "Type", "Category",
        "Amount", "Payment Method", "Description"
    ];

    const rows = transactions.map(item => [
        item.date,
        getTransactionType(item),
        item.category,
        item.amount,
        item.payment || "Cash",
        item.description || ""
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(","))
        .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "financeflow-transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
    showToast("CSV downloaded successfully.");
});

/* ==========================================
   LIGHT / DARK THEME
========================================== */

function applyTheme(theme) {
    const isDark = theme === "dark";

    document.body.classList.toggle("dark-mode", isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");

    if (themeToggle) {
        themeToggle.innerHTML = isDark
            ? "<span>☀</span><span>Switch to Light Mode</span>"
            : "<span>☾</span><span>Switch to Dark Mode</span>";
    }

    const metaTheme = $('meta[name="theme-color"]');

    if (metaTheme) {
        metaTheme.content = isDark ? "#101915" : "#f5f8f6";
    }
}

themeToggle?.addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark-mode");
    applyTheme(isDark ? "light" : "dark");
    renderChart();
    showToast(isDark ? "Light mode enabled." : "Dark mode enabled.");
});

applyTheme(localStorage.getItem("theme") || "light");

/* ==========================================
   FILTER EVENTS
========================================== */

[searchInput, filterType, filterCategory, filterMonth, sortSelect]
    .forEach(element => {
        element?.addEventListener("input", renderTransactions);
        element?.addEventListener("change", renderTransactions);
    });

chartType?.addEventListener("change", renderChart);

/* ==========================================
   TODAY DATE
========================================== */

function renderTodayDate() {
    const element = $("#today-date");

    if (element) {
        element.textContent = new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }
}

/* ==========================================
   ACCOUNT DROPDOWN + LOGOUT
========================================== */

function setupAccountMenu() {
    const avatar = $(".topbar-avatar");

    if (!avatar) return;

    avatar.textContent = "P";
    avatar.setAttribute("role", "button");
    avatar.setAttribute("tabindex", "0");
    avatar.setAttribute("aria-label", "Open account menu");

    const profile = document.createElement("div");
    profile.className = "account-menu";
    profile.id = "account-menu";

    profile.innerHTML = `
        <div class="account-menu-heading">
            <strong>Pooja Chauhan</strong>
            <span>Personal Account</span>
        </div>
        <button type="button" data-account-action="profile">My Portfolio</button>
        <button type="button" data-account-action="settings">Settings</button>
        <button type="button" data-account-action="logout">Log Out</button>
    `;

    avatar.parentElement.style.position = "relative";
    avatar.parentElement.appendChild(profile);

    const toggle = () => profile.classList.toggle("show");

    avatar.addEventListener("click", toggle);
    avatar.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggle();
        }
    });

    document.addEventListener("click", event => {
        if (!avatar.parentElement.contains(event.target)) {
            profile.classList.remove("show");
        }
    });

    profile.addEventListener("click", event => {
        const button = event.target.closest("[data-account-action]");
        if (!button) return;

        profile.classList.remove("show");

        const action = button.dataset.accountAction;

        if (action === "profile") {
            navigateTo("#portfolio-section");
        }

        if (action === "settings") {
            navigateTo("#settings-section");
        }

        if (action === "logout") {
            logout();
        }
    });
}

/* ==========================================
   LOGOUT - LOCAL APP SESSION
========================================== */

function logout() {
    showConfirm(
        "Log Out",
        "This will close your current local workspace session. Your saved transactions and budget will remain on this device.",
        () => {
            sessionStorage.setItem("financeflowLoggedOut", "true");
            showLoggedOutScreen();
        }
    );
}

function showLoggedOutScreen() {
    let screen = $("#logout-screen");

    if (!screen) {
        screen = document.createElement("div");
        screen.id = "logout-screen";
        screen.className = "logout-screen";

        screen.innerHTML = `
            <div class="logout-box">
                <div class="logout-logo">F</div>
                <h2>You are logged out</h2>
                <p>Your FinanceFlow data is still saved on this device.</p>
                <button type="button" class="primary-button" id="continue-session">
                    Continue as Pooja
                </button>
            </div>
        `;

        document.body.appendChild(screen);
    }

    screen.classList.add("show");

    $("#continue-session")?.addEventListener("click", () => {
        sessionStorage.removeItem("financeflowLoggedOut");
        screen.classList.remove("show");
        showToast("Welcome back!");
    }, { once: true });
}

/* ==========================================
   SETTINGS PAGE
========================================== */

function setupSettings() {
    const main = $(".main-content");
    const footer = $(".footer");

    if (!main || $("#settings-section")) return;

    const section = document.createElement("section");

    section.className = "page-section";
    section.id = "settings-section";

    section.innerHTML = `
        <div class="section-heading">
            <div>
                <p class="section-eyebrow">PREFERENCES</p>
                <h2>Settings</h2>
                <p>Manage your FinanceFlow workspace.</p>
            </div>
        </div>

        <div class="settings-grid">
            <div class="settings-panel">
                <h3>Appearance</h3>
                <p>Choose how FinanceFlow looks on your device.</p>
                <button class="secondary-button" id="settings-theme">
                    Change Theme
                </button>
            </div>

            <div class="settings-panel">
                <h3>Account</h3>
                <p>Pooja Chauhan</p>
                <span>Personal Workspace</span>
                <button class="secondary-button" id="settings-profile">
                    View Portfolio
                </button>
            </div>

            <div class="settings-panel">
                <h3>Export Data</h3>
                <p>Download your transaction history as a CSV file.</p>
                <button class="secondary-button" id="settings-export">
                    Export Transactions
                </button>
            </div>

            <div class="settings-panel">
                <h3>Delete All Transactions</h3>
                <p>Remove saved transactions from this browser. This cannot be undone.</p>
                <button class="danger-button" id="clear-data">
                    Clear Transaction Data
                </button>
            </div>
        </div>

        <div class="settings-note">
            <strong>Privacy note:</strong>
            FinanceFlow currently stores data locally in this browser.
            It does not use a connected account or cloud login.
        </div>
    `;

    if (footer) {
        main.insertBefore(section, footer);
    } else {
        main.appendChild(section);
    }

    $("#settings-theme")?.addEventListener("click", () => {
        const dark = document.body.classList.contains("dark-mode");
        applyTheme(dark ? "light" : "dark");
        renderChart();
    });

    $("#settings-profile")?.addEventListener("click", () => {
        navigateTo("#portfolio-section");
    });

    $("#settings-export")?.addEventListener("click", () => {
        exportButton?.click();
    });

    $("#clear-data")?.addEventListener("click", () => {
        showConfirm(
            "Clear All Transactions",
            "This permanently deletes all saved transactions. Your monthly budget and theme will remain.",
            () => {
                transactions = [];
                saveTransactions();
                renderApp();
                showToast("All transactions cleared.");
            }
        );
    });
}

/* ==========================================
   SIDEBAR NAVIGATION
========================================== */

function setupNavigation() {
    const nav = $(".sidebar-nav");

    if (nav && !$("#settings-nav-link")) {
        const link = document.createElement("a");

        link.href = "#settings-section";
        link.className = "nav-link";
        link.id = "settings-nav-link";
        link.innerHTML = "<span>⚙</span> Settings";

        nav.appendChild(link);
    }

    document.querySelectorAll(".sidebar-nav a").forEach(link => {
        link.addEventListener("click", () => {
            document.querySelectorAll(".sidebar-nav a")
                .forEach(item => item.classList.remove("active"));

            link.classList.add("active");

            $("#sidebar")?.classList.remove("sidebar-open");
        });
    });

    window.addEventListener("hashchange", updateActiveNavigation);

    updateActiveNavigation();
}

function navigateTo(hash) {
    const target = document.querySelector(hash);

    if (!target) return;

    target.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    history.replaceState(null, "", hash);

    updateActiveNavigation();
}

function updateActiveNavigation() {
    const hash = location.hash || "#dashboard";

    document.querySelectorAll(".sidebar-nav a").forEach(link => {
        link.classList.toggle("active", link.getAttribute("href") === hash);
    });
}

/* ==========================================
   MOBILE MENU
========================================== */

$("#mobile-menu")?.addEventListener("click", () => {
    $("#sidebar")?.classList.toggle("sidebar-open");
});

document.addEventListener("click", event => {
    const sidebar = $("#sidebar");
    const menuButton = $("#mobile-menu");

    if (
        sidebar &&
        menuButton &&
        !sidebar.contains(event.target) &&
        !menuButton.contains(event.target)
    ) {
        sidebar.classList.remove("sidebar-open");
    }
});

/* ==========================================
   PORTFOLIO HELPERS
========================================== */

function setupPortfolio() {
    const portfolioHeading = $("#portfolio-section .portfolio-intro h1");

    if (portfolioHeading) {
        portfolioHeading.textContent = "Pooja Chauhan";
    }

    const avatar = $(".topbar-avatar");

    if (avatar) avatar.title = "Pooja Chauhan - Account";
}

/* ==========================================
   MAIN RENDER
========================================== */

function renderApp() {
    populateFilterCategories();
    renderTransactions();
    renderSummary();
    renderBudget();
    renderChart();
}

function initializeApp() {
    if (dateInput && !dateInput.value) {
        dateInput.value = today();
    }

    renderTodayDate();
    setupSettings();
    setupNavigation();
    setupAccountMenu();
    setupPortfolio();
    renderApp();

    if (sessionStorage.getItem("financeflowLoggedOut") === "true") {
        showLoggedOutScreen();
    }
}

initializeApp();

/* ==========================================
   FINANCEFLOW - END
========================================== */