
// ==========================================
// 1. SELECT HTML ELEMENTS
// ==========================================

const transactionType = document.querySelector("#transection");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const paymentInput = document.querySelector("#payment-method");
const descriptionInput = document.querySelector("#description");

const addButton = document.querySelector("#add-transection");
const cancelEditButton = document.querySelector("#cancel-edit");

const list = document.querySelector("#list");

const totalIncome = document.querySelector("#total-income");
const totalExpense = document.querySelector("#total-expense");
const netBalance = document.querySelector("#net-balance");
const savingsRate = document.querySelector("#savings-rate");

const searchInput = document.querySelector("#search");
const filterType = document.querySelector("#filter-type");
const filterCategory = document.querySelector("#filter-category");
const filterMonth = document.querySelector("#filter-month");
const sortSelect = document.querySelector("#sort");

const chart = document.querySelector("#chart");
const chartType = document.querySelector("#chart-type");

const budgetProgress = document.querySelector("#budget-progress");
const budgetSpent = document.querySelector("#budget-spent");
const budgetLimit = document.querySelector("#budget-limit");
const budgetMessage = document.querySelector("#budget-message");

const setBudgetButton = document.querySelector("#set-budget");
const exportButton = document.querySelector("#export-csv");

const emptyState = document.querySelector("#empty-state");
const themeToggle = document.querySelector("#theme-toggle");


// ==========================================
// 2. APPLICATION DATA
// ==========================================

const categories = {
    Income: [
        "Salary",
        "Freelance",
        "Business",
        "Investment",
        "Other"
    ],

    Expense: [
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


// ==========================================
// 3. LOCAL STORAGE
// ==========================================

let transactions = [];

try {
    transactions = JSON.parse(
        localStorage.getItem("transactions")
    ) || [];

    if (!Array.isArray(transactions)) {
        transactions = [];
    }

} catch (error) {
    console.error("Transaction storage error:", error);
    transactions = [];
}

let budget = Number(
    localStorage.getItem("monthlyBudget")
) || 0;

let editingId = null;


// ==========================================
// 4. HELPER FUNCTIONS
// ==========================================

function saveData() {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
}

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}

function getToday() {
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

function formatDate(date) {
    if (!date) return "-";

    const [year, month, day] = date.split("-");

    return `${day}/${month}/${year}`;
}


// ==========================================
// 5. CATEGORY OPTIONS
// ==========================================

function updateCategories(selectedCategory = "") {

    const type = transactionType.value;

    categoryInput.innerHTML = "";

    // Default option
    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = "Select Category";
    defaultOption.disabled = true;
    defaultOption.selected = !selectedCategory;

    categoryInput.appendChild(defaultOption);

    // Check category type
    if (!categories[type]) {
        console.error("Category type not found:", type);
        return;
    }

    // Generate category options
    categories[type].forEach(category => {

        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        categoryInput.appendChild(option);

    });

    // Restore selected category while editing
    if (
        selectedCategory &&
        categories[type].includes(selectedCategory)
    ) {
        categoryInput.value = selectedCategory;
    } else {
        categoryInput.value = "";
    }

}


// ==========================================
// 6. FILTER CATEGORY OPTIONS
// ==========================================

function updateFilterCategories() {

    const selectedValue = filterCategory.value;

    const selectedType = filterType.value;

    let availableCategories = [];

    if (selectedType === "All") {

        availableCategories = [
            ...categories.Income,
            ...categories.Expense
        ];

    } else {

        availableCategories = categories[selectedType] || [];

    }

    filterCategory.innerHTML = "";

    const allOption = document.createElement("option");

    allOption.value = "All";
    allOption.textContent = "All Categories";

    filterCategory.appendChild(allOption);

    [...new Set(availableCategories)].forEach(category => {

        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        filterCategory.appendChild(option);

    });

    filterCategory.value = availableCategories.includes(selectedValue)
        ? selectedValue
        : "All";

}


// ==========================================
// 7. ADD / UPDATE TRANSACTION
// ==========================================

function addTransaction() {

    const type = transactionType.value;

    const amount = Number(amountInput.value);

    const category = categoryInput.value;

    const date = dateInput.value;

    const payment = paymentInput.value;

    const description = descriptionInput.value.trim();


    // Amount validation
    if (
        !amountInput.value ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        alert("Please enter a valid amount!");

        amountInput.focus();

        return;

    }


    // Category validation
    if (
        !category ||
        !categories[type]?.includes(category)
    ) {

        alert("Please select a valid category!");

        categoryInput.focus();

        return;

    }


    // Date validation
    if (!date) {

        alert("Please select a date!");

        return;

    }

    if (date > getToday()) {

        alert("Future dates are not allowed!");

        return;

    }


    // Update existing transaction
    if (editingId !== null) {

        const transaction = transactions.find(
            item => item.id === editingId
        );

        if (!transaction) return;

        transaction.type = type;
        transaction.amount = amount;
        transaction.category = category;
        transaction.date = date;
        transaction.payment = payment;
        transaction.description = description;

    } else {

        // Create new transaction
        const newTransaction = {

            id: Date.now(),

            type: type,

            amount: amount,

            category: category,

            date: date,

            payment: payment,

            description: description,

            createdAt: new Date().toISOString()

        };

        transactions.unshift(newTransaction);

    }

    saveData();

    resetForm();

    render();

}


// ==========================================
// 8. RESET FORM
// ==========================================

function resetForm() {

    editingId = null;

    transactionType.value = "Income";

    amountInput.value = "";

    dateInput.value = getToday();

    paymentInput.value = "Cash";

    descriptionInput.value = "";

    updateCategories();

    addButton.innerText = "+ Add Transaction";

    cancelEditButton.classList.add("hidden");

}


// ==========================================
// 9. EDIT TRANSACTION
// ==========================================

function editTransaction(id) {

    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) return;

    editingId = id;

    transactionType.value = transaction.type;

    // Keep existing category selected
    updateCategories(transaction.category);

    amountInput.value = transaction.amount;

    dateInput.value = transaction.date;

    paymentInput.value = transaction.payment;

    descriptionInput.value = transaction.description || "";

    addButton.innerText = "Update Transaction";

    cancelEditButton.classList.remove("hidden");

    document.querySelector(".form-section").scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================
// 10. DELETE TRANSACTION
// ==========================================

function deleteTransaction(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;

    transactions = transactions.filter(
        item => item.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    saveData();

    render();

}


// ==========================================
// 11. UPDATE SUMMARY
// ==========================================

function updateSummary() {

    const income = transactions

        .filter(item => item.type === "Income")

        .reduce((total, item) => total + item.amount, 0);


    const expense = transactions

        .filter(item => item.type === "Expense")

        .reduce((total, item) => total + item.amount, 0);


    const balance = income - expense;

    const savings = income === 0
        ? 0
        : (balance / income) * 100;


    totalIncome.innerText = formatCurrency(income);

    totalExpense.innerText = formatCurrency(expense);

    netBalance.innerText = formatCurrency(balance);

    savingsRate.innerText = savings.toFixed(1) + "%";

    netBalance.style.color = balance < 0
        ? "#d63031"
        : "";

}


// ==========================================
// 12. MONTHLY BUDGET
// ==========================================

function updateBudget() {

    const currentMonth = getToday().slice(0, 7);

    const monthlyExpenses = transactions

        .filter(item =>
            item.type === "Expense" &&
            item.date.startsWith(currentMonth)
        )

        .reduce((total, item) => total + item.amount, 0);


    const percentage = budget > 0
        ? (monthlyExpenses / budget) * 100
        : 0;


    budgetSpent.innerText =
        formatCurrency(monthlyExpenses) + " spent";

    budgetLimit.innerText =
        "Budget: " + formatCurrency(budget);

    budgetProgress.style.width =
        Math.min(percentage, 100) + "%";


    if (budget === 0) {

        budgetMessage.innerText =
            "Set your monthly budget to get started.";

        budgetProgress.style.background = "#bd527c";

    } else if (percentage >= 100) {

        budgetMessage.innerText =
            "⚠️ Budget exceeded! Try to control your spending.";

        budgetProgress.style.background = "#d63031";

    } else if (percentage >= 80) {

        budgetMessage.innerText =
            "⚠️ You are close to your monthly budget limit.";

        budgetProgress.style.background = "#e5a000";

    } else {

        budgetMessage.innerText =
            `You have ${formatCurrency(budget - monthlyExpenses)} remaining.`;

        budgetProgress.style.background = "#219653";

    }

}


// ==========================================
// 13. SET MONTHLY BUDGET
// ==========================================

function setBudget() {

    const value = prompt(
        "Enter your monthly expense budget:",
        budget || ""
    );

    if (value === null) return;

    const newBudget = Number(value);

    if (!Number.isFinite(newBudget) || newBudget <= 0) {

        alert("Please enter a valid budget!");

        return;

    }

    budget = newBudget;

    localStorage.setItem(
        "monthlyBudget",
        budget
    );

    updateBudget();

}


// ==========================================
// 14. SEARCH AND FILTER
// ==========================================

function getFilteredTransactions() {

    let filtered = [...transactions];

    const search = searchInput.value.toLowerCase().trim();

    const type = filterType.value;

    const category = filterCategory.value;

    const month = filterMonth.value;


    // Search
    filtered = filtered.filter(item => {

        return (

            String(item.category || "").toLowerCase().includes(search) ||

            String(item.description || "").toLowerCase().includes(search) ||

            String(item.payment || "").toLowerCase().includes(search) ||

            String(item.type || "").toLowerCase().includes(search)

        );

    });


    // Type Filter
    if (type !== "All") {

        filtered = filtered.filter(
            item => item.type === type
        );

    }


    // Category Filter
    if (category !== "All") {

        filtered = filtered.filter(
            item => item.category === category
        );

    }


    // Month Filter
    if (month) {

        filtered = filtered.filter(
            item => item.date.startsWith(month)
        );

    }


    // Sorting
    switch (sortSelect.value) {

        case "newest":

            filtered.sort(
                (a, b) => b.date.localeCompare(a.date)
            );

            break;


        case "oldest":

            filtered.sort(
                (a, b) => a.date.localeCompare(b.date)
            );

            break;


        case "high":

            filtered.sort(
                (a, b) => b.amount - a.amount
            );

            break;


        case "low":

            filtered.sort(
                (a, b) => a.amount - b.amount
            );

            break;

    }

    return filtered;

}


// ==========================================
// 15. RENDER TRANSACTION TABLE
// ==========================================

function renderTransactions() {

    list.innerHTML = "";

    const filtered = getFilteredTransactions();


    filtered.forEach(transaction => {

        const tr = document.createElement("tr");


        // Description
        const descriptionCell = document.createElement("td");

        descriptionCell.textContent =
            transaction.description || transaction.type;


        // Category
        const categoryCell = document.createElement("td");

        categoryCell.textContent = transaction.category;


        // Date
        const dateCell = document.createElement("td");

        dateCell.textContent = formatDate(transaction.date);


        // Payment
        const paymentCell = document.createElement("td");

        paymentCell.textContent = transaction.payment;


        // Amount
        const amountCell = document.createElement("td");

        amountCell.className = transaction.type === "Income"
            ? "income-amount"
            : "expense-amount";

        const sign = transaction.type === "Income" ? "+" : "-";

        amountCell.textContent =
            sign + formatCurrency(transaction.amount);


        // Type Badge
        const typeBadge = document.createElement("span");

        typeBadge.className =
            transaction.type === "Income"
                ? "type-badge income-badge"
                : "type-badge expense-badge";

        typeBadge.textContent = transaction.type;

        descriptionCell.prepend(typeBadge);


        // Action Buttons
        const actionCell = document.createElement("td");

        const actionDiv = document.createElement("div");

        actionDiv.className = "action-buttons";


        // Edit Button
        const editButton = document.createElement("button");

        editButton.textContent = "✏️";

        editButton.title = "Edit";

        editButton.addEventListener("click", () => {

            editTransaction(transaction.id);

        });


        // Delete Button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "🗑️";

        deleteButton.className = "delete-btn";

        deleteButton.title = "Delete";

        deleteButton.addEventListener("click", () => {

            deleteTransaction(transaction.id);

        });


        actionDiv.appendChild(editButton);

        actionDiv.appendChild(deleteButton);

        actionCell.appendChild(actionDiv);


        // Append cells
        tr.appendChild(descriptionCell);

        tr.appendChild(categoryCell);

        tr.appendChild(dateCell);

        tr.appendChild(paymentCell);

        tr.appendChild(amountCell);

        tr.appendChild(actionCell);

        list.appendChild(tr);

    });


    emptyState.style.display =
        filtered.length === 0 ? "block" : "none";

}


// ==========================================
// 16. DYNAMIC CATEGORY CHART
// ==========================================

function renderChart() {

    chart.innerHTML = "";

    const selectedType = chartType.value;

    const categoryTotals = {};


    transactions

        .filter(item => item.type === selectedType)

        .forEach(item => {

            if (!categoryTotals[item.category]) {

                categoryTotals[item.category] = 0;

            }

            categoryTotals[item.category] += item.amount;

        });


    const entries = Object.entries(categoryTotals);

    const maxValue = Math.max(
        ...entries.map(item => item[1]),
        0
    );


    if (entries.length === 0) {

        const message = document.createElement("p");

        message.className = "chart-empty";

        message.textContent = "No data available for this chart.";

        chart.appendChild(message);

        return;

    }


    entries.sort((a, b) => b[1] - a[1]);


    entries.forEach(([category, amount]) => {

        const row = document.createElement("div");

        row.className = "chart-row";


        const label = document.createElement("span");

        label.className = "chart-label";

        label.textContent = category;


        const barContainer = document.createElement("div");

        barContainer.className = "bar-container";


        const bar = document.createElement("div");

        bar.className = "bar";

        bar.style.width =
            (amount / maxValue) * 100 + "%";


        if (selectedType === "Income") {

            bar.style.background = "#219653";

        }


        const value = document.createElement("span");

        value.className = "chart-value";

        value.textContent = formatCurrency(amount);


        barContainer.appendChild(bar);

        row.appendChild(label);

        row.appendChild(barContainer);

        row.appendChild(value);

        chart.appendChild(row);

    });

}


// ==========================================
// 17. EXPORT CSV
// ==========================================

function exportCSV() {

    if (transactions.length === 0) {

        alert("No transactions available to export!");

        return;

    }


    const headers = [
        "Type",
        "Amount",
        "Category",
        "Date",
        "Payment Method",
        "Description"
    ];


    const rows = transactions.map(item => [

        item.type,

        item.amount,

        item.category,

        item.date,

        item.payment,

        item.description || ""

    ]);


    function escapeCSV(value) {

        return '"' +
            String(value).replace(/"/g, '""') +
            '"';

    }


    const csvContent = [

        headers.map(escapeCSV).join(","),

        ...rows.map(row =>
            row.map(escapeCSV).join(",")
        )

    ].join("\n");


    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "expense-report.csv";

    link.click();

    URL.revokeObjectURL(url);

}


// ==========================================
// 18. DARK / LIGHT MODE
// ==========================================

function setTheme(theme) {

    document.body.classList.toggle(
        "dark",
        theme === "dark"
    );

    themeToggle.textContent =
        theme === "dark" ? "☀️" : "🌙";

    localStorage.setItem("theme", theme);

}


themeToggle.addEventListener("click", () => {

    const isDark =
        document.body.classList.contains("dark");

    setTheme(isDark ? "light" : "dark");

});


// ==========================================
// 19. MAIN RENDER FUNCTION
// ==========================================

function render() {

    updateSummary();

    updateBudget();

    renderTransactions();

    renderChart();

}


// ==========================================
// 20. EVENT LISTENERS
// ==========================================

addButton.addEventListener(
    "click",
    addTransaction
);


cancelEditButton.addEventListener("click", () => {

    resetForm();

});


transactionType.addEventListener("change", () => {

    updateCategories();

});


filterType.addEventListener("change", () => {

    updateFilterCategories();

    renderTransactions();

});


searchInput.addEventListener("input", renderTransactions);

filterCategory.addEventListener("change", renderTransactions);

filterMonth.addEventListener("change", renderTransactions);

sortSelect.addEventListener("change", renderTransactions);

chartType.addEventListener("change", renderChart);

setBudgetButton.addEventListener("click", setBudget);

exportButton.addEventListener("click", exportCSV);


// ==========================================
// 21. INITIALIZE APPLICATION
// ==========================================

dateInput.value = getToday();

updateCategories();

updateFilterCategories();

setTheme(
    localStorage.getItem("theme") || "light"
);

render();
