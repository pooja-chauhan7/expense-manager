
// =============================================
// FINANCEFLOW - PERSONAL FINANCE MANAGER
// COMPLETE JAVASCRIPT
// =============================================

// 1. SELECT ELEMENTS
const transactionForm = document.querySelector("#transection");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const paymentInput = document.querySelector("#payment-method");
const descriptionInput = document.querySelector("#description");

const addButton = document.querySelector("#add-transection");
const cancelEditButton = document.querySelector("#cancel-edit");
const transactionList = document.querySelector("#list");

const totalIncome = document.querySelector("#total-income");
const totalExpense = document.querySelector("#total-expense");
const netBalance = document.querySelector("#net-balance");
const savingsRate = document.querySelector("#savings-rate");

const searchInput = document.querySelector("#search");
const filterType = document.querySelector("#filter-type");
const filterCategory = document.querySelector("#filter-category");
const filterMonth = document.querySelector("#filter-month");
const sortSelect = document.querySelector("#sort");

const chartCanvas = document.querySelector("#chart");
const chartType = document.querySelector("#chart-type");

const budgetProgress = document.querySelector("#budget-progress");
const budgetSpent = document.querySelector("#budget-spent");
const budgetLimit = document.querySelector("#budget-limit");
const budgetMessage = document.querySelector("#budget-message");
const setBudgetButton = document.querySelector("#set-budget");

const exportButton = document.querySelector("#export-csv");
const emptyState = document.querySelector("#empty-state");
const themeToggle = document.querySelector("#theme-toggle");

// =============================================
// 2. APP DATA
// =============================================

let transactions = JSON.parse(
    localStorage.getItem("transactions")
) || [];

let monthlyBudget = Number(
    localStorage.getItem("monthlyBudget")
) || 0;

let editingId = null;

// =============================================
// 3. HELPER FUNCTIONS
// =============================================

const saveTransactions = () => {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
};

const saveBudget = () => {
    localStorage.setItem("monthlyBudget", monthlyBudget);
};

const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
};

const today = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const escapeHTML = (value) => {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[char];
    });
};

const getMonthKey = (date) => {
    return String(date || "").slice(0, 7);
};

const getCurrentMonthTransactions = () => {
    const currentMonth = today().slice(0, 7);

    return transactions.filter(
        (item) => getMonthKey(item.date) === currentMonth
    );
};

// =============================================
// 4. TOAST NOTIFICATION
// =============================================

function showToast(message) {
    let toast = document.querySelector("#app-toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "app-toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timeout);

    showToast.timeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// =============================================
// 5. ADD TRANSACTION
// =============================================

if (transactionForm) {
    transactionForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const amount = Number(amountInput.value);
        const category = categoryInput.value;
        const date = dateInput.value;
        const payment = paymentInput?.value || "Cash";
        const description = descriptionInput?.value.trim() || "";

        if (!Number.isFinite(amount) || amount <= 0) {
            showToast("Please enter a valid amount.");
            amountInput.focus();
            return;
        }

        if (!category || !date) {
            showToast("Please fill all required fields.");
            return;
        }

        const transactionType = category.toLowerCase() === "salary" ||
            category.toLowerCase() === "freelance" ||
            category.toLowerCase() === "business" ||
            category.toLowerCase() === "investment" ||
            category.toLowerCase() === "income" ||
            category.toLowerCase() === "other income"
            ? "income"
            : "expense";

        const transaction = {
            id: editingId || Date.now().toString(),
            amount,
            category,
            type: transactionType,
            date,
            payment,
            description
        };

        if (editingId) {
            transactions = transactions.map((item) =>
                String(item.id) === String(editingId)
                    ? transaction
                    : item
            );

            showToast("Transaction updated successfully!");
        } else {
            transactions.push(transaction);
            showToast("Transaction added successfully!");
        }

        saveTransactions();
        resetForm();
        renderApp();
    });
}

// =============================================
// 6. RESET FORM
// =============================================

function resetForm() {
    transactionForm?.reset();

    editingId = null;

    if (addButton) {
        addButton.textContent = "Add Transaction";
    }

    if (cancelEditButton) {
        cancelEditButton.style.display = "none";
    }

    if (dateInput) {
        dateInput.value = today();
    }
}

cancelEditButton?.addEventListener("click", resetForm);

// =============================================
// 7. EDIT TRANSACTION
// =============================================

function editTransaction(id) {
    const transaction = transactions.find(
        (item) => String(item.id) === String(id)
    );

    if (!transaction) return;

    editingId = transaction.id;

    amountInput.value = transaction.amount;
    categoryInput.value = transaction.category;
    dateInput.value = transaction.date;

    if (paymentInput) {
        paymentInput.value = transaction.payment || "Cash";
    }

    if (descriptionInput) {
        descriptionInput.value = transaction.description || "";
    }

    if (addButton) {
        addButton.textContent = "Update Transaction";
    }

    if (cancelEditButton) {
        cancelEditButton.style.display = "inline-flex";
    }

    transactionForm?.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// =============================================
// 8. DELETE TRANSACTION
// =============================================

function deleteTransaction(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    transactions = transactions.filter(
        (item) => String(item.id) !== String(id)
    );

    saveTransactions();
    renderApp();

    showToast("Transaction deleted.");
}

// =============================================
// 9. FILTER TRANSACTIONS
// =============================================

function getFilteredTransactions() {
    let filtered = [...transactions];

    const search = searchInput?.value.toLowerCase().trim() || "";
    const type = filterType?.value || "all";
    const category = filterCategory?.value || "all";
    const month = filterMonth?.value || "all";
    const sort = sortSelect?.value || "newest";

    if (search) {
        filtered = filtered.filter((item) =>
            `${item.category} ${item.description} ${item.payment}`
                .toLowerCase()
                .includes(search)
        );
    }

    if (type !== "all") {
        filtered = filtered.filter(
            (item) => item.type === type
        );
    }

    if (category !== "all") {
        filtered = filtered.filter(
            (item) => item.category === category
        );
    }

    if (month !== "all") {
        filtered = filtered.filter(
            (item) => getMonthKey(item.date) === month
        );
    }

    if (sort === "newest") {
        filtered.sort((a, b) => b.date.localeCompare(a.date));
    } else if (sort === "oldest") {
        filtered.sort((a, b) => a.date.localeCompare(b.date));
    } else if (sort === "high") {
        filtered.sort((a, b) => b.amount - a.amount);
    } else if (sort === "low") {
        filtered.sort((a, b) => a.amount - b.amount);
    }

    return filtered;
}

// =============================================
// 10. DISPLAY TRANSACTIONS
// =============================================

function renderTransactions() {
    if (!transactionList) return;

    const filtered = getFilteredTransactions();

    transactionList.innerHTML = "";

    if (filtered.length === 0) {
        if (emptyState) emptyState.style.display = "block";
        return;
    }

    if (emptyState) emptyState.style.display = "none";

    filtered.forEach((item) => {
        const row = document.createElement("tr");

        const safeId = escapeHTML(item.id);
        const safeCategory = escapeHTML(item.category);
        const safeDate = escapeHTML(item.date);
        const safePayment = escapeHTML(item.payment || "Cash");
        const safeDescription = escapeHTML(item.description || "-");

        const isIncome = item.type === "income";

        row.innerHTML = `
            <td>
                <strong>${safeCategory}</strong>
                <br>
                <small>${safeDescription}</small>
            </td>

            <td>${safeDate}</td>

            <td>${safePayment}</td>

            <td class="${isIncome ? "income-text" : "expense-text"}">
                ${isIncome ? "+" : "-"}${formatCurrency(item.amount)}
            </td>

            <td>
                <div class="action-buttons">
                    <button type="button" data-action="edit" data-id="${safeId}" aria-label="Edit transaction">✏️</button>
                    <button type="button" data-action="delete" data-id="${safeId}" aria-label="Delete transaction">🗑️</button>
                </div>
            </td>
        `;

        transactionList.appendChild(row);
    });
}

// =============================================
// 11. SUMMARY CARDS
// =============================================

function renderSummary() {
    const income = transactions
        .filter((item) => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expense = transactions
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const balance = income - expense;

    const rate = income > 0
        ? (balance / income) * 100
        : 0;

    if (totalIncome) {
        totalIncome.textContent = formatCurrency(income);
    }

    if (totalExpense) {
        totalExpense.textContent = formatCurrency(expense);
    }

    if (netBalance) {
        netBalance.textContent = formatCurrency(balance);
    }

    if (savingsRate) {
        savingsRate.textContent = `${rate.toFixed(1)}%`;
    }
}

// =============================================
// 12. MONTHLY BUDGET
// =============================================

function renderBudget() {
    const currentTransactions = getCurrentMonthTransactions();

    const spent = currentTransactions
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const percentage = monthlyBudget > 0
        ? (spent / monthlyBudget) * 100
        : 0;

    if (budgetSpent) {
        budgetSpent.textContent = formatCurrency(spent);
    }

    if (budgetLimit) {
        budgetLimit.textContent = formatCurrency(monthlyBudget);
    }

    if (budgetProgress) {
        budgetProgress.style.width =
            `${Math.min(percentage, 100)}%`;

        budgetProgress.style.background =
            percentage >= 100 ? "#e05252" :
            percentage >= 80 ? "#e6a23c" :
            "#16a36a";
    }

    if (budgetMessage) {
        if (monthlyBudget <= 0) {
            budgetMessage.textContent = "Set a monthly budget to start tracking.";
        } else if (spent > monthlyBudget) {
            budgetMessage.textContent =
                `Budget exceeded by ${formatCurrency(spent - monthlyBudget)}.`;
        } else {
            budgetMessage.textContent =
                `${formatCurrency(monthlyBudget - spent)} remaining this month.`;
        }
    }
}

setBudgetButton?.addEventListener("click", () => {
    const value = prompt(
        "Enter your monthly budget in INR:",
        monthlyBudget || ""
    );

    if (value === null) return;

    const budget = Number(value);

    if (!Number.isFinite(budget) || budget <= 0) {
        showToast("Please enter a valid budget.");
        return;
    }

    monthlyBudget = budget;
    saveBudget();
    renderBudget();

    showToast("Monthly budget updated!");
});

// =============================================
// 13. ANALYTICS CHART
// =============================================

function renderChart() {
    if (!chartCanvas) return;

    const context = chartCanvas.getContext("2d");

    if (!context) return;

    const width = chartCanvas.clientWidth || 500;
    const height = 280;

    const ratio = window.devicePixelRatio || 1;

    chartCanvas.width = width * ratio;
    chartCanvas.height = height * ratio;

    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const currentMonth = today().slice(0, 7);

    const monthlyTransactions = transactions.filter(
        (item) => getMonthKey(item.date) === currentMonth
    );

    const categoryTotals = {};

    monthlyTransactions
        .filter((item) => item.type === "expense")
        .forEach((item) => {
            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) +
                Number(item.amount);
        });

    const data = Object.entries(categoryTotals);

    const isDark = document.body.classList.contains("dark-mode");

    const textColor = isDark ? "#e8f0eb" : "#44534a";
    const gridColor = isDark ? "#2b3b32" : "#e8eeea";

    context.clearRect(0, 0, width, height);

    if (data.length === 0) {
        context.fillStyle = textColor;
        context.font = "14px Arial";
        context.textAlign = "center";

        context.fillText(
            "No expense data for this month",
            width / 2,
            height / 2
        );

        return;
    }

    const maxValue = Math.max(...data.map((item) => item[1]));
    const padding = 35;
    const chartHeight = height - 75;
    const chartWidth = width - padding * 2;

    context.strokeStyle = gridColor;
    context.beginPath();
    context.moveTo(padding, 15);
    context.lineTo(padding, chartHeight + 15);
    context.lineTo(width - 10, chartHeight + 15);
    context.stroke();

    if (chartType?.value === "pie") {
        const total = data.reduce((sum, item) => sum + item[1], 0);

        const colors = [
            "#16a36a", "#4388d6", "#e6a23c",
            "#d66b8b", "#8c75d8", "#40a7b5",
            "#e07843", "#7eaa64"
        ];

        let startAngle = -Math.PI / 2;

        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * 0.30;

        data.forEach((item, index) => {
            const angle = (item[1] / total) * Math.PI * 2;

            context.beginPath();
            context.moveTo(centerX, centerY);
            context.arc(
                centerX,
                centerY,
                radius,
                startAngle,
                startAngle + angle
            );

            context.closePath();
            context.fillStyle = colors[index % colors.length];
            context.fill();

            startAngle += angle;
        });

        return;
    }

    const barWidth = Math.min(
        55,
        chartWidth / data.length * 0.55
    );

    const gap = chartWidth / data.length;

    data.forEach((item, index) => {
        const barHeight = (item[1] / maxValue) * chartHeight;

        const x = padding + index * gap + (gap - barWidth) / 2;
        const y = chartHeight + 15 - barHeight;

        context.fillStyle = "#16a36a";

        context.beginPath();
        context.roundRect(
            x,
            y,
            barWidth,
            barHeight,
            6
        );

        context.fill();

        context.fillStyle = textColor;
        context.font = "11px Arial";
        context.textAlign = "center";

        context.fillText(
            item[0].slice(0, 9),
            x + barWidth / 2,
            height - 12
        );
    });
}

// =============================================
// 14. CSV EXPORT
// =============================================

exportButton?.addEventListener("click", () => {
    if (transactions.length === 0) {
        showToast("No transactions available to export.");
        return;
    }

    const headers = [
        "Date",
        "Type",
        "Category",
        "Amount",
        "Payment Method",
        "Description"
    ];

    const rows = transactions.map((item) => [
        item.date,
        item.type,
        item.category,
        item.amount,
        item.payment || "Cash",
        item.description || ""
    ]);

    const csvContent = [
        headers,
        ...rows
    ].map((row) =>
        row.map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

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

// =============================================
// 15. DARK MODE
// =============================================

function applyTheme() {
    const theme = localStorage.getItem("theme") || "light";

    document.body.classList.toggle(
        "dark-mode",
        theme === "dark"
    );

    if (themeToggle) {
        themeToggle.textContent =
            theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
    }
}

themeToggle?.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark-mode");

    localStorage.setItem(
        "theme",
        isDark ? "dark" : "light"
    );

    applyTheme();
    renderChart();
});

// =============================================
// 16. FILTER EVENT LISTENERS
// =============================================

[
    searchInput,
    filterType,
    filterCategory,
    filterMonth,
    sortSelect
].forEach((element) => {
    element?.addEventListener("input", renderTransactions);
    element?.addEventListener("change", renderTransactions);
});

// =============================================
// 17. CHART TYPE CHANGE
// =============================================

chartType?.addEventListener("change", renderChart);

// =============================================
// 18. TRANSACTION ACTIONS
// =============================================

transactionList?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") {
        editTransaction(id);
    }

    if (action === "delete") {
        deleteTransaction(id);
    }
});

// =============================================
// 19. RENDER COMPLETE APP
// =============================================

function renderApp() {
    renderTransactions();
    renderSummary();
    renderBudget();
    renderChart();
}

// =============================================
// 20. INITIALIZE APP
// =============================================

function initializeApp() {
    applyTheme();

    if (dateInput && !dateInput.value) {
        dateInput.value = today();
    }

    if (cancelEditButton) {
        cancelEditButton.style.display = "none";
    }

    renderApp();
}

initializeApp();

// =============================================
// FINANCEFLOW JAVASCRIPT COMPLETE
// =============================================
