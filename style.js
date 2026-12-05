
// ============================================
// FINANCEFLOW - PERSONAL FINANCE MANAGER
// ============================================


// ============================================
// 1. SELECT HTML ELEMENTS
// ============================================

const transactionForm = document.querySelector("#transection");

const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const paymentMethodInput = document.querySelector("#payment-method");
const descriptionInput = document.querySelector("#description");

const addTransactionButton = document.querySelector("#add-transection");
const cancelEditButton = document.querySelector("#cancel-edit");

const transactionList = document.querySelector("#list");

const totalIncomeElement = document.querySelector("#total-income");
const totalExpenseElement = document.querySelector("#total-expense");
const netBalanceElement = document.querySelector("#net-balance");
const savingsRateElement = document.querySelector("#savings-rate");

const searchInput = document.querySelector("#search");
const filterType = document.querySelector("#filter-type");
const filterCategory = document.querySelector("#filter-category");
const filterMonth = document.querySelector("#filter-month");
const sortSelect = document.querySelector("#sort");

const chartContainer = document.querySelector("#chart");
const chartType = document.querySelector("#chart-type");

const budgetProgress = document.querySelector("#budget-progress");
const budgetSpent = document.querySelector("#budget-spent");
const budgetLimit = document.querySelector("#budget-limit");
const budgetMessage = document.querySelector("#budget-message");
const setBudgetButton = document.querySelector("#set-budget");

const exportButton = document.querySelector("#export-csv");
const emptyState = document.querySelector("#empty-state");

const themeToggle = document.querySelector("#theme-toggle");


// ============================================
// 2. CATEGORY DATA
// ============================================

const categories = {

    income: [
        "Salary",
        "Freelance",
        "Business",
        "Investment",
        "Other"
    ],

    expense: [
        "Food",
        "Transport",
        "Shopping",
        "Bills",
        "Entertainment",
        "Health",
        "Education",
        "Rent",
        "Other"
    ]

};


// ============================================
// 3. LOCAL STORAGE
// ============================================

let transactions = JSON.parse(
    localStorage.getItem("transactions")
) || [];

let monthlyBudget = Number(
    localStorage.getItem("monthlyBudget")
) || 0;

let currentEditId = null;

let pendingModalAction = null;


function saveTransactions() {

    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );

}


function saveBudget() {

    localStorage.setItem(
        "monthlyBudget",
        monthlyBudget
    );

}


// ============================================
// 4. HELPER FUNCTIONS
// ============================================

function formatCurrency(value) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2

    }).format(value);

}


function generateId() {

    return Date.now().toString() +
        Math.random().toString(36).substring(2, 7);

}


function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        })[character]
    );

}


function formatDate(dateString) {

    if (!dateString) return "-";

    const date = new Date(dateString + "T00:00:00");

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-IN", {

        day: "2-digit",
        month: "short",
        year: "numeric"

    });

}


function getMonthKey(dateString) {

    return String(dateString || "").slice(0, 7);

}


// ============================================
// 5. TOAST NOTIFICATION
// ============================================

function showToast(message, type = "success") {

    const toast = document.querySelector("#app-toast");
    const toastMessage = document.querySelector("#toast-message");

    if (!toast || !toastMessage) return;

    toastMessage.textContent = message;

    toast.className = `app-toast show ${type}`;

    clearTimeout(showToast.timeout);

    showToast.timeout = setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}


// ============================================
// 6. CUSTOM CONFIRMATION MODAL
// ============================================

function openModal(title, message, callback) {

    const modal = document.querySelector("#app-modal");

    if (!modal) {

        const confirmed = window.confirm(message);

        if (confirmed && callback) callback();

        return;

    }

    document.querySelector("#modal-title").textContent = title;

    document.querySelector("#modal-message").textContent = message;

    pendingModalAction = callback;

    modal.hidden = false;

}


function closeModal() {

    const modal = document.querySelector("#app-modal");

    if (modal) modal.hidden = true;

    pendingModalAction = null;

}


document.querySelector("#modal-cancel")?.addEventListener(
    "click",
    closeModal
);


document.querySelector("#modal-confirm")?.addEventListener(
    "click",
    () => {

        if (pendingModalAction) {

            pendingModalAction();

        }

        closeModal();

    }
);


// ============================================
// 7. CATEGORY DROPDOWN
// ============================================

function populateCategories() {

    categoryInput.innerHTML = `
        <option value="">Select category</option>
    `;

    Object.entries(categories).forEach(([type, items]) => {

        const group = document.createElement("optgroup");

        group.label = type.toUpperCase();

        items.forEach(category => {

            const option = document.createElement("option");

            option.value = category;
            option.textContent = category;

            group.appendChild(option);

        });

        categoryInput.appendChild(group);

    });

    filterCategory.innerHTML = `
        <option value="all">All Categories</option>
    `;

    const allCategories = [
        ...categories.income,
        ...categories.expense
    ];

    allCategories.forEach(category => {

        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        filterCategory.appendChild(option);

    });

}


// ============================================
// 8. GET CURRENT MONTH TRANSACTIONS
// ============================================

function getCurrentMonthTransactions() {

    const currentMonth = getMonthKey(getTodayDate());

    return transactions.filter(transaction => {

        return getMonthKey(transaction.date) === currentMonth;

    });

}


// ============================================
// 9. CALCULATE SUMMARY
// ============================================

function updateSummary() {

    let income = 0;
    let expense = 0;

    transactions.forEach(transaction => {

        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "income") {

            income += amount;

        } else {

            expense += amount;

        }

    });

    const balance = income - expense;

    const savingsRate = income > 0
        ? ((balance / income) * 100)
        : 0;

    totalIncomeElement.textContent = formatCurrency(income);

    totalExpenseElement.textContent = formatCurrency(expense);

    netBalanceElement.textContent = formatCurrency(balance);

    savingsRateElement.textContent =
        `${savingsRate.toFixed(1)}%`;

}


// ============================================
// 10. ADD TRANSACTION
// ============================================

transactionForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const amount = Number(amountInput.value);

    const category = categoryInput.value;

    const date = dateInput.value;

    const paymentMethod = paymentMethodInput.value;

    const description = descriptionInput.value.trim();

    if (!Number.isFinite(amount) || amount <= 0) {

        showToast("Please enter a valid amount.", "error");

        return;

    }

    if (!category || !date) {

        showToast("Please fill all required fields.", "error");

        return;

    }

    const type = categories.income.includes(category)
        ? "income"
        : "expense";

    if (currentEditId !== null) {

        transactions = transactions.map(transaction => {

            if (String(transaction.id) === String(currentEditId)) {

                return {

                    ...transaction,

                    amount,
                    category,
                    type,
                    date,
                    paymentMethod,
                    description

                };

            }

            return transaction;

        });

        showToast("Transaction updated successfully!");

    } else {

        const newTransaction = {

            id: generateId(),
            amount,
            category,
            type,
            date,
            paymentMethod,
            description

        };

        transactions.push(newTransaction);

        showToast("Transaction added successfully!");

    }

    saveTransactions();

    resetForm();

    renderApp();

});


// ============================================
// 11. RESET FORM
// ============================================

function resetForm() {

    transactionForm.reset();

    currentEditId = null;

    addTransactionButton.textContent = "+ Add Transaction";

    cancelEditButton.hidden = true;

    dateInput.value = getTodayDate();

}


// ============================================
// 12. EDIT TRANSACTION
// ============================================

function editTransaction(id) {

    const transaction = transactions.find(item => {

        return String(item.id) === String(id);

    });

    if (!transaction) return;

    currentEditId = transaction.id;

    amountInput.value = transaction.amount;

    categoryInput.value = transaction.category;

    dateInput.value = transaction.date;

    paymentMethodInput.value =
        transaction.paymentMethod || "Cash";

    descriptionInput.value =
        transaction.description || "";

    addTransactionButton.textContent = "Update Transaction";

    cancelEditButton.hidden = false;

    transactionForm.scrollIntoView({

        behavior: "smooth",
        block: "center"

    });

}


cancelEditButton.addEventListener("click", resetForm);


// ============================================
// 13. DELETE TRANSACTION
// ============================================

function deleteTransaction(id) {

    openModal(

        "Delete Transaction",

        "Are you sure you want to delete this transaction?",

        () => {

            transactions = transactions.filter(transaction => {

                return String(transaction.id) !== String(id);

            });

            saveTransactions();

            renderApp();

            showToast("Transaction deleted successfully!");

        }

    );

}


// ============================================
// 14. DISPLAY TRANSACTIONS
// ============================================

function renderTransactions() {

    transactionList.innerHTML = "";

    const filteredTransactions = getFilteredTransactions();

    if (filteredTransactions.length === 0) {

        emptyState.hidden = false;

        return;

    }

    emptyState.hidden = true;

    filteredTransactions.forEach(transaction => {

        const row = document.createElement("tr");

        const type = transaction.type === "income"
            ? "income"
            : "expense";

        const sign = type === "income" ? "+" : "-";

        const amountClass = type === "income"
            ? "income-text"
            : "expense-text";

        const description = escapeHTML(
            transaction.description || transaction.category
        );

        const category = escapeHTML(transaction.category);

        const payment = escapeHTML(
            transaction.paymentMethod || "Cash"
        );

        const id = escapeHTML(transaction.id);

        row.innerHTML = `

            <td>
                <div class="transaction-name">
                    <strong>${description}</strong>
                    <small>${category}</small>
                </div>
            </td>

            <td>
                <span class="category-badge">
                    ${category}
                </span>
            </td>

            <td>${formatDate(transaction.date)}</td>

            <td>${payment}</td>

            <td class="${amountClass}">
                ${sign}${formatCurrency(Number(transaction.amount))}
            </td>

            <td>
                <div class="action-buttons">

                    <button
                        class="edit-button"
                        type="button"
                        data-action="edit"
                        data-id="${id}"
                        aria-label="Edit transaction">
                        ✎
                    </button>

                    <button
                        class="delete-button"
                        type="button"
                        data-action="delete"
                        data-id="${id}"
                        aria-label="Delete transaction">
                        ×
                    </button>

                </div>
            </td>

        `;

        transactionList.appendChild(row);

    });

}


// ============================================
// 15. FILTER TRANSACTIONS
// ============================================

function getFilteredTransactions() {

    let filtered = [...transactions];

    const searchTerm = searchInput.value.toLowerCase().trim();

    const selectedType = filterType.value;

    const selectedCategory = filterCategory.value;

    const selectedMonth = filterMonth.value;

    filtered = filtered.filter(transaction => {

        const description = String(
            transaction.description || ""
        ).toLowerCase();

        const category = String(
            transaction.category || ""
        ).toLowerCase();

        const payment = String(
            transaction.paymentMethod || ""
        ).toLowerCase();

        const matchesSearch =
            description.includes(searchTerm) ||
            category.includes(searchTerm) ||
            payment.includes(searchTerm);

        const matchesType =
            selectedType === "all" ||
            transaction.type === selectedType;

        const matchesCategory =
            selectedCategory === "all" ||
            transaction.category === selectedCategory;

        const matchesMonth =
            !selectedMonth ||
            getMonthKey(transaction.date) === selectedMonth;

        return (
            matchesSearch &&
            matchesType &&
            matchesCategory &&
            matchesMonth
        );

    });

    switch (sortSelect.value) {

        case "newest":

            filtered.sort((a, b) =>
                new Date(b.date) - new Date(a.date)
            );

            break;

        case "oldest":

            filtered.sort((a, b) =>
                new Date(a.date) - new Date(b.date)
            );

            break;

        case "high":

            filtered.sort((a, b) =>
                Number(b.amount) - Number(a.amount)
            );

            break;

        case "low":

            filtered.sort((a, b) =>
                Number(a.amount) - Number(b.amount)
            );

            break;

    }

    return filtered;

}


// ============================================
// 16. FILTER EVENT LISTENERS
// ============================================

searchInput.addEventListener("input", renderTransactions);

filterType.addEventListener("change", renderTransactions);

filterCategory.addEventListener("change", renderTransactions);

filterMonth.addEventListener("change", renderTransactions);

sortSelect.addEventListener("change", renderTransactions);


// ============================================
// 17. TABLE ACTIONS
// ============================================

transactionList.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;

    if (button.dataset.action === "edit") {

        editTransaction(id);

    }

    if (button.dataset.action === "delete") {

        deleteTransaction(id);

    }

});


// ============================================
// 18. MONTHLY BUDGET
// ============================================

function updateBudget() {

    const currentTransactions = getCurrentMonthTransactions();

    const spent = currentTransactions.reduce((total, transaction) => {

        if (transaction.type === "expense") {

            return total + Number(transaction.amount);

        }

        return total;

    }, 0);

    budgetSpent.textContent = formatCurrency(spent);

    if (monthlyBudget <= 0) {

        budgetLimit.textContent = "Not Set";

        budgetProgress.style.width = "0%";

        budgetMessage.textContent =
            "Set a monthly budget to track your spending.";

        return;

    }

    budgetLimit.textContent = formatCurrency(monthlyBudget);

    const percentage = (spent / monthlyBudget) * 100;

    budgetProgress.style.width =
        `${Math.min(percentage, 100)}%`;

    if (percentage >= 100) {

        budgetMessage.textContent =
            "You have exceeded your monthly budget!";

    } else if (percentage >= 80) {

        budgetMessage.textContent =
            "Warning: You are close to your monthly budget.";

    } else {

        budgetMessage.textContent =
            `You have used ${percentage.toFixed(1)}% of your monthly budget.`;

    }

}


// ============================================
// 19. BUDGET MODAL
// ============================================

const budgetModal = document.querySelector("#budget-modal");

const budgetInput = document.querySelector("#budget-input");

const budgetSaveButton = document.querySelector("#budget-save");

const budgetCancelButton = document.querySelector("#budget-cancel");


setBudgetButton.addEventListener("click", function () {

    budgetInput.value = monthlyBudget || "";

    budgetModal.hidden = false;

});


budgetCancelButton.addEventListener("click", function () {

    budgetModal.hidden = true;

});


budgetSaveButton.addEventListener("click", function () {

    const value = Number(budgetInput.value);

    if (!Number.isFinite(value) || value <= 0) {

        showToast("Please enter a valid budget amount.", "error");

        return;

    }

    monthlyBudget = value;

    saveBudget();

    updateBudget();

    budgetModal.hidden = true;

    showToast("Monthly budget saved successfully!");

});


// ============================================
// 20. CATEGORY ANALYTICS
// ============================================

function renderChart() {

    chartContainer.innerHTML = "";

    const expenseTransactions = transactions.filter(transaction => {

        return transaction.type === "expense";

    });

    if (expenseTransactions.length === 0) {

        chartContainer.innerHTML = `
            <p class="chart-empty">
                No expense data available yet.
            </p>
        `;

        return;

    }

    const categoryTotals = {};

    expenseTransactions.forEach(transaction => {

        const category = transaction.category;

        categoryTotals[category] =
            (categoryTotals[category] || 0) +
            Number(transaction.amount);

    });

    const entries = Object.entries(categoryTotals);

    const total = entries.reduce((sum, item) => {

        return sum + item[1];

    }, 0);

    if (chartType.value === "doughnut") {

        renderDoughnutChart(entries, total);

        return;

    }

    entries.sort((a, b) => b[1] - a[1]);

    entries.forEach(([category, amount]) => {

        const percentage = (amount / total) * 100;

        const item = document.createElement("div");

        item.className = "chart-item";

        item.innerHTML = `

            <div class="chart-label">
                <strong>${escapeHTML(category)}</strong>
                <span>${formatCurrency(amount)}</span>
            </div>

            <div class="chart-bar-track">

                <div
                    class="chart-bar"
                    style="width: ${percentage}%">
                </div>

            </div>

            <small>${percentage.toFixed(1)}%</small>

        `;

        chartContainer.appendChild(item);

    });

}


// ============================================
// 21. DOUGHNUT CHART
// ============================================

function renderDoughnutChart(entries, total) {

    const colors = [

        "#16a085",
        "#3498db",
        "#9b59b6",
        "#f39c12",
        "#e74c3c",
        "#1abc9c",
        "#34495e",
        "#e67e22",
        "#7f8c8d"

    ];

    let currentAngle = 0;

    const gradientParts = entries.map(([category, amount], index) => {

        const percentage = (amount / total) * 100;

        const startAngle = currentAngle;

        currentAngle += percentage * 3.6;

        return `${colors[index % colors.length]} ${startAngle}deg ${currentAngle}deg`;

    });

    const chart = document.createElement("div");

    chart.className = "doughnut-chart";

    chart.style.background =
        `conic-gradient(${gradientParts.join(", ")})`;

    chart.innerHTML = `
        <div class="doughnut-center">
            <strong>${formatCurrency(total)}</strong>
            <small>Total Expenses</small>
        </div>
    `;

    chartContainer.appendChild(chart);

    const legend = document.createElement("div");

    legend.className = "chart-legend";

    entries.forEach(([category, amount], index) => {

        const item = document.createElement("div");

        item.className = "legend-item";

        item.innerHTML = `

            <span
                class="legend-color"
                style="background: ${colors[index % colors.length]}">
            </span>

            <span>${escapeHTML(category)}</span>

            <strong>${formatCurrency(amount)}</strong>

        `;

        legend.appendChild(item);

    });

    chartContainer.appendChild(legend);

}


chartType.addEventListener("change", renderChart);


// ============================================
// 22. EXPORT CSV
// ============================================

exportButton.addEventListener("click", function () {

    if (transactions.length === 0) {

        showToast("No transactions available to export.", "error");

        return;

    }

    const headers = [

        "Date",
        "Type",
        "Category",
        "Description",
        "Payment Method",
        "Amount"

    ];

    const rows = transactions.map(transaction => [

        transaction.date,
        transaction.type,
        transaction.category,
        transaction.description || "",
        transaction.paymentMethod || "Cash",
        transaction.amount

    ]);

    const csvContent = [

        headers,

        ...rows

    ].map(row => {

        return row.map(value => {

            const escaped = String(value ?? "").replace(/"/g, '""');

            return `"${escaped}"`;

        }).join(",");

    }).join("\n");

    const blob = new Blob(

        ["\uFEFF" + csvContent],

        { type: "text/csv;charset=utf-8;" }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "financeflow-transactions.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    showToast("CSV exported successfully!");

});


// ============================================
// 23. DARK MODE
// ============================================

function applyTheme() {

    const savedTheme = localStorage.getItem("theme") || "light";

    document.body.classList.toggle(
        "dark-mode",
        savedTheme === "dark"
    );

    themeToggle.textContent =
        savedTheme === "dark" ? "☀" : "☾";

}


themeToggle.addEventListener("click", function () {

    const isDark = document.body.classList.toggle("dark-mode");

    localStorage.setItem(
        "theme",
        isDark ? "dark" : "light"
    );

    themeToggle.textContent = isDark ? "☀" : "☾";

});


// ============================================
// 24. SIDEBAR ACTIVE NAVIGATION
// ============================================

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(link => {

    link.addEventListener("click", function () {

        navLinks.forEach(item => {

            item.classList.remove("active");

        });

        this.classList.add("active");

    });

});


// ============================================
// 25. RENDER ALL APP DATA
// ============================================

function renderApp() {

    updateSummary();

    renderTransactions();

    updateBudget();

    renderChart();

}


// ============================================
// 26. INITIALIZE APPLICATION
// ============================================

function initializeApp() {

    populateCategories();

    dateInput.value = getTodayDate();

    applyTheme();

    renderApp();

}


initializeApp();


// ============================================
// FINANCEFLOW JAVASCRIPT COMPLETED
// ============================================
