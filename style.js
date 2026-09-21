const transection = document.querySelector("#transection");
const transectionlist = document.querySelector("#list");
const amount = document.querySelector("#amount");
const category = document.querySelector("#category");
const datesection = document.querySelector("#date");
const addtransection = document.querySelector("#add-transection");

const totalincome = document.querySelector("#total-income");
const totalexpense = document.querySelector("#total-expense");
const netbalance = document.querySelector("#net-balance");

const filtercategory = document.querySelector("#filter-category");
const filtermonth = document.querySelector("#filter-month");

const chartTitle = document.querySelector("#chart-title");

const barLabel1 = document.querySelector("#bar-label-1");
const barLabel2 = document.querySelector("#bar-label-2");
const barLabel3 = document.querySelector("#bar-label-3");

const bar1 = document.querySelector("#bar-1");
const bar2 = document.querySelector("#bar-2");
const bar3 = document.querySelector("#bar-3");

let transections = JSON.parse(localStorage.getItem("transections")) || [];

const incomeCategories = ["Salary", "Freelance", "Other"];
const expenseCategories = ["Food", "Transport", "Fun"];

let today = new Date().toISOString().split("T")[0];

datesection.max = today;

function saveData() {
    localStorage.setItem("transections", JSON.stringify(transections));
}

function updateCategories() {
    category.innerHTML = "";

    let categories;

    if (transection.value === "Income") {
        categories = incomeCategories;
    } else {
        categories = expenseCategories;
    }

    categories.forEach(function(item) {
        let option = document.createElement("option");

        option.value = item;
        option.textContent = item;

        category.appendChild(option);
    });
}

function displayTransactions(data) {
    transectionlist.innerHTML = "";

    data.forEach(function(task) {
        let li = document.createElement("li");

        let text = document.createElement("span");

        text.textContent =
            task.amount + " | " +
            task.datesection + " | " +
            task.category + " | " +
            task.type;

        let deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        li.appendChild(text);
        li.appendChild(deleteButton);

        transectionlist.appendChild(li);

        deleteButton.addEventListener("click", function() {
            transections = transections.filter(function(item) {
                return item.id !== task.id;
            });

            saveData();
            updateDashboard();
        });
    });
}

function updateSummary(data) {
    let income = 0;
    let expense = 0;

    data.forEach(function(task) {

        if (task.type === "Income") {
            income += Number(task.amount);
        }

        if (task.type === "Expense") {
            expense += Number(task.amount);
        }

    });

    totalincome.textContent = income;
    totalexpense.textContent = expense;
    netbalance.textContent = income - expense;
}

function updateChart(data) {

    let categories;

    if (transection.value === "Income") {

        categories = incomeCategories;

        chartTitle.textContent = "Income by Category";

    } else {

        categories = expenseCategories;

        chartTitle.textContent = "Expense by Category";
    }

    barLabel1.textContent = categories[0];
    barLabel2.textContent = categories[1];
    barLabel3.textContent = categories[2];

    let value1 = 0;
    let value2 = 0;
    let value3 = 0;

    data.forEach(function(task) {

        if (task.type !== transection.value) {
            return;
        }

        if (task.category === categories[0]) {
            value1 += Number(task.amount);
        }

        if (task.category === categories[1]) {
            value2 += Number(task.amount);
        }

        if (task.category === categories[2]) {
            value3 += Number(task.amount);
        }

    });

    let total = value1 + value2 + value3;

    let percentage1 = 0;
    let percentage2 = 0;
    let percentage3 = 0;

    if (total > 0) {

        percentage1 = (value1 / total) * 100;
        percentage2 = (value2 / total) * 100;
        percentage3 = (value3 / total) * 100;

    }

    bar1.style.width = percentage1 + "%";
    bar2.style.width = percentage2 + "%";
    bar3.style.width = percentage3 + "%";

    bar1.textContent = value1 > 0 ? "₹" + value1 : "0";
    bar2.textContent = value2 > 0 ? "₹" + value2 : "0";
    bar3.textContent = value3 > 0 ? "₹" + value3 : "0";
}

function getFilteredTransactions() {

    let selectedCategory = filtercategory.value;
    let selectedMonth = filtermonth.value;

    let filteredData = transections.filter(function(task) {

        let categoryMatch = true;
        let monthMatch = true;

        if (selectedCategory !== "All") {
            categoryMatch = task.category === selectedCategory;
        }

        if (selectedMonth !== "") {
            monthMatch = task.datesection.startsWith(selectedMonth);
        }

        return categoryMatch && monthMatch;

    });

    return filteredData;
}

function updateDashboard() {

    let data = getFilteredTransactions();

    displayTransactions(data);

    updateSummary(data);

    updateChart(data);
}

addtransection.addEventListener("click", function() {

    let typeValue = transection.value;
    let amountValue = amount.value;
    let dateValue = datesection.value;
    let categoryValue = category.value;

    if (amountValue === "" || dateValue === "") {

        alert("Please enter amount and date.");

        return;
    }

    if (dateValue > today) {

        alert("Future date is not allowed.");

        return;
    }

    let newTransaction = {

        id: Date.now(),

        amount: Number(amountValue),

        datesection: dateValue,

        category: categoryValue,

        type: typeValue
    };

    transections.push(newTransaction);

    saveData();

    updateDashboard();

    amount.value = "";

    datesection.value = "";
});

transection.addEventListener("change", function() {

    updateCategories();

    filtercategory.value = "All";

    updateDashboard();
});

filtercategory.addEventListener("change", function() {

    updateDashboard();
});

filtermonth.addEventListener("change", function() {

    updateDashboard();
});

updateCategories();

updateDashboard();