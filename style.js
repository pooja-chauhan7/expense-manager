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

const foodbar = document.querySelector("#food-bar");
const transportbar = document.querySelector("#transport-bar");
const funbar = document.querySelector("#fun-bar");

let transections = JSON.parse(localStorage.getItem("transections")) || [];

function saveData() {
    localStorage.setItem("transections", JSON.stringify(transections));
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
    let food = 0;
    let transport = 0;
    let fun = 0;

    data.forEach(function(task) {
        if (task.type === "Expense" && task.category === "Food") {
            food += Number(task.amount);
        }

        if (task.type === "Expense" && task.category === "Transport") {
            transport += Number(task.amount);
        }

        if (task.type === "Expense" && task.category === "Fun") {
            fun += Number(task.amount);
        }
    });

    let total = food + transport + fun;

    let foodPercentage = 0;
    let transportPercentage = 0;
    let funPercentage = 0;

    if (total > 0) {
        foodPercentage = (food / total) * 100;
        transportPercentage = (transport / total) * 100;
        funPercentage = (fun / total) * 100;
    }

    foodbar.style.width = foodPercentage + "%";
    transportbar.style.width = transportPercentage + "%";
    funbar.style.width = funPercentage + "%";

    foodbar.textContent = food > 0 ? "₹" + food : "0";
    transportbar.textContent = transport > 0 ? "₹" + transport : "0";
    funbar.textContent = fun > 0 ? "₹" + fun : "0";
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

    let newTransaction = {
        id: Date.now(),
        amount: amountValue,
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

filtercategory.addEventListener("change", function() {
    updateDashboard();
});

filtermonth.addEventListener("change", function() {
    updateDashboard();
});

updateDashboard();