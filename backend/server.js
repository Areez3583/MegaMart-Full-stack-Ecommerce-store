
let express = require("express");
let cors = require("cors");
let sql = require("mssql/msnodesqlv8");
let connection = require("./db");
let app = express();
app.use(cors());
app.use(express.json());

// Tables
let tables = {
products: {name: "Products", id: "ProductID", columns: ["ProductName", "Price", "Stock", "CategoryID"]},
categories: {name: "Categories", id: "CategoryID", columns: ["CategoryName"]},
customers: {name: "Customers", id: "UserID", columns: ["Address", "City"]},
orders: {name: "Orders", id: "OrderID", columns: ["UserID", "OrderDate", "Status"]},
payments: {name: "Payments", id: "PaymentID", columns: ["OrderID", "Amount", "PaymentMethod", "PaymentDate"]}
};

let methods = ["Cash on Delivery", "Card", "JazzCash", "EasyPaisa"];

// Error Handling
function errorMessage(res, error) {
let message = error.message;
if (error.number === 2627 || error.number === 2601) {
message = "Duplicate record is not allowed";
}
else if (error.number === 547) {
message = "Invalid reference or constraint violation";
}
else if (error.number === 515) {
message = "Required field cannot be empty";
}
else if (error.number === 2628 || error.number === 8152) {
message = "Entered text is too long";
}
res.status(400).json({message: message});
}

// Get Table
function getTable(name) {
if (!Object.hasOwn(tables, name)) {
throw new Error("Table not found");
}
return tables[name];
}

// Input Validation
function addInputs(request, columns, data) {
for (let col of columns) {
let value = data[col];
if (value === undefined || value === null || String(value).trim() === "") {
throw new Error(col + " is required");
}
if (col.endsWith("ID") || col === "Quantity") {
value = Number(value);
if (!Number.isInteger(value) || value <= 0) {
throw new Error("Invalid " + col);
}
request.input(col, sql.Int, value);
continue;
}
if (col === "Stock") {
value = Number(value);
if (!Number.isInteger(value) || value < 0) {
throw new Error("Invalid stock");
}
request.input(col, sql.Int, value);
continue;
}
if (["Price", "Amount", "UnitPrice"].includes(col)) {
value = Number(value);
if (!Number.isFinite(value) || value <= 0) {
throw new Error(col + " must be greater than zero");
}
request.input(col, sql.Decimal(10,2), value);
continue;
}
if (col === "Status" && !["Pending", "Shipped", "Delivered", "Cancelled"].includes(value)) {
throw new Error("Invalid order status");
}
if (col === "PaymentMethod" && !methods.includes(value)) {
throw new Error("Invalid payment method");
}
if (col.endsWith("Date")) {
if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
throw new Error("Invalid date");
}
let date = new Date(value + "T00:00:00Z");
if (isNaN(date.getTime()) || date.toISOString().slice(0,10) !== value) {
throw new Error("Invalid date");
}
request.input(col, sql.Date, date);
continue;
}
if (typeof value !== "string") {
throw new Error("Invalid " + col);
}
request.input(col, value.trim());
}
}

// Rollback Transaction
async function rollback(transaction) {
if (transaction) {
try {
await transaction.rollback();
} catch(error) {
console.log(error.message);
}
}
}

// View Order Details
app.get("/orderdetails", async function(req, res) {
try {
let pool = await connection;
let result = await pool.request().query("SELECT * FROM OrderDetails");
res.json(result.recordset);
} catch(error) {
errorMessage(res, error);
}
});

// Add Order Details
app.post("/orderdetails", async function(req, res) {
try {
let pool = await connection;
let request = pool.request();
addInputs(request, ["OrderID", "ProductID", "Quantity", "UnitPrice"], req.body);
await request.query("INSERT INTO OrderDetails (OrderID, ProductID, Quantity, UnitPrice) VALUES (@OrderID, @ProductID, @Quantity, @UnitPrice)");
res.json({message: "Order details added"});
} catch(error) {
errorMessage(res, error);
}
});

// Update Order Details
app.put("/orderdetails/:oid/:pid", async function(req, res) {
try {
let pool = await connection;
let request = pool.request();
addInputs(request, ["OrderID", "ProductID", "Quantity", "UnitPrice"], {
OrderID: req.params.oid,
ProductID: req.params.pid,
Quantity: req.body.Quantity,
UnitPrice: req.body.UnitPrice
});
let result = await request.query("UPDATE OrderDetails SET Quantity = @Quantity, UnitPrice = @UnitPrice WHERE OrderID = @OrderID AND ProductID = @ProductID");
if (result.rowsAffected[0] === 0) {
throw new Error("Record not found");
}
res.json({message: "Order details updated"});
} catch(error) {
errorMessage(res, error);
}
});

// Delete Order Details
app.delete("/orderdetails/:oid/:pid", async function(req, res) {
try {
let pool = await connection;
let request = pool.request();
addInputs(request, ["OrderID", "ProductID"], {
OrderID: req.params.oid,
ProductID: req.params.pid
});
let result = await request.query("DELETE FROM OrderDetails WHERE OrderID = @OrderID AND ProductID = @ProductID");
if (result.rowsAffected[0] === 0) {
throw new Error("Record not found");
}
res.json({message: "Order details deleted"});
} catch(error) {
errorMessage(res, error);
}
});

// Customer Registration
app.post("/register", async function(req, res) {
let transaction;
try {
let {FirstName, LastName, Email, Address, City} = req.body;
if (![FirstName, LastName, Email, Address, City].every(value => typeof value === "string" && value.trim())) {
throw new Error("All fields are required");
}
Email = Email.trim();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(Email)) {
throw new Error("Invalid email address");
}
let pool = await connection;
transaction = new sql.Transaction(pool);
await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
let result = await transaction.request().query("SELECT ISNULL(MAX(UserID),0)+1 AS ID FROM Users");
let id = result.recordset[0].ID;
await transaction.request()
.input("id", sql.Int, id)
.input("fname", FirstName.trim())
.input("lname", LastName.trim())
.input("email", Email)
.query("INSERT INTO Users (UserID, FirstName, LastName, Email, UserType) VALUES (@id, @fname, @lname, @email, 'Customer')");
await transaction.request()
.input("id", sql.Int, id)
.input("address", Address.trim())
.input("city", City.trim())
.query("INSERT INTO Customers (UserID, Address, City) VALUES (@id, @address, @city)");
await transaction.commit();
res.json({message: "Customer registered successfully", UserID: id});
} catch(error) {
await rollback(transaction);
errorMessage(res, error);
}
});

// Checkout
app.post("/checkout", async function(req, res) {
let transaction;
try {
let {UserID, cart, PaymentMethod} = req.body;
UserID = Number(UserID);
if (!Number.isInteger(UserID) || UserID <= 0 || !Array.isArray(cart) || cart.length === 0 || !methods.includes(PaymentMethod)) {
throw new Error("Invalid checkout details");
}
let pool = await connection;
transaction = new sql.Transaction(pool);
await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
let order = await transaction.request().query("SELECT ISNULL(MAX(OrderID),0)+1 AS ID FROM Orders");
let orderID = order.recordset[0].ID;
let total = 0;
await transaction.request()
.input("oid", sql.Int, orderID)
.input("uid", sql.Int, UserID)
.query("INSERT INTO Orders (OrderID, UserID, OrderDate, Status) VALUES (@oid, @uid, GETDATE(), 'Pending')");

let items = {};
for (let item of cart) {
let id = Number(item.ProductID);
if (!Number.isInteger(id) || id <= 0) {
throw new Error("Invalid product ID");
}
items[id] = (items[id] || 0) + 1;
}

for (let id in items) {
let qty = items[id];
let result = await transaction.request()
.input("pid", sql.Int, Number(id))
.query("SELECT Price, Stock FROM Products WHERE ProductID = @pid");
let product = result.recordset[0];
if (!product || product.Stock < qty) {
throw new Error("Insufficient stock");
}
total = total + Number(product.Price) * qty;
await transaction.request()
.input("oid", sql.Int, orderID)
.input("pid", sql.Int, Number(id))
.input("qty", sql.Int, qty)
.input("price", sql.Decimal(10,2), product.Price)
.query("INSERT INTO OrderDetails (OrderID, ProductID, Quantity, UnitPrice) VALUES (@oid, @pid, @qty, @price)");
await transaction.request()
.input("pid", sql.Int, Number(id))
.input("qty", sql.Int, qty)
.query("UPDATE Products SET Stock = Stock - @qty WHERE ProductID = @pid");
}

let payment = await transaction.request().query("SELECT ISNULL(MAX(PaymentID),0)+1 AS ID FROM Payments");
await transaction.request()
.input("id", sql.Int, payment.recordset[0].ID)
.input("oid", sql.Int, orderID)
.input("amount", sql.Decimal(10,2), total)
.input("method", sql.VarChar(30), PaymentMethod)
.query("INSERT INTO Payments (PaymentID, OrderID, Amount, PaymentMethod, PaymentDate) VALUES (@id, @oid, @amount, @method, GETDATE())");
await transaction.commit();
res.json({message: "Order placed successfully", OrderID: orderID, Total: total});
} catch(error) {
await rollback(transaction);
errorMessage(res, error);
}
});

// SQL Reports
let reports = {
equi: "SELECT U.FirstName, U.LastName, C.City FROM Users U JOIN Customers C ON U.UserID = C.UserID",
theta: "SELECT A.ProductName AS ExpensiveProduct, B.ProductName AS CheaperProduct FROM Products A JOIN Products B ON A.Price > B.Price",
natural: "SELECT P.ProductID, P.ProductName, P.Price, P.Stock, C.CategoryID, C.CategoryName FROM Products P JOIN Categories C ON P.CategoryID = C.CategoryID",
left: "SELECT U.FirstName, O.OrderID FROM Users U LEFT JOIN Orders O ON U.UserID = O.UserID",
right: "SELECT P.ProductName, C.CategoryName FROM Products P RIGHT JOIN Categories C ON P.CategoryID = C.CategoryID",
full: "SELECT O.OrderID, P.PaymentID, P.Amount FROM Orders O FULL OUTER JOIN Payments P ON O.OrderID = P.OrderID",
self: "SELECT A.UserID AS Customer1, B.UserID AS Customer2, A.City FROM Customers A JOIN Customers B ON A.City = B.City AND A.UserID < B.UserID",
grouping: "SELECT CategoryID, COUNT(*) AS TotalProducts FROM Products GROUP BY CategoryID HAVING COUNT(*) > 1",
subquery: "SELECT U.UserID, U.FirstName, U.LastName FROM Users U JOIN Customers C ON U.UserID = C.UserID WHERE NOT EXISTS (SELECT 1 FROM Orders O WHERE O.UserID = C.UserID)",
bestsellers: "SELECT P.ProductName, SUM(D.Quantity) AS TotalSold FROM Products P JOIN OrderDetails D ON P.ProductID = D.ProductID JOIN Orders O ON D.OrderID = O.OrderID WHERE O.Status = 'Delivered' GROUP BY P.ProductID, P.ProductName ORDER BY TotalSold DESC"
};

// Display Reports
app.get("/reports/:name", async function(req, res) {
try {
if (!Object.hasOwn(reports, req.params.name)) {
throw new Error("Report not found");
}
let pool = await connection;
let result = await pool.request().query(reports[req.params.name]);
res.json(result.recordset);
} catch(error) {
errorMessage(res, error);
}
});

// View Records
app.get("/:table", async function(req, res) {
try {
let t = getTable(req.params.table);
let pool = await connection;
let result = await pool.request().query("SELECT * FROM " + t.name);
res.json(result.recordset);
} catch(error) {
errorMessage(res, error);
}
});

// Search Record
app.get("/:table/:id", async function(req, res) {
try {
let t = getTable(req.params.table);
let pool = await connection;
let request = pool.request();
addInputs(request, [t.id], {[t.id]: req.params.id});
let result = await request.query(`SELECT * FROM ${t.name} WHERE ${t.id} = @${t.id}`);
res.json(result.recordset);
} catch(error) {
errorMessage(res, error);
}
});

// Insert Record
app.post("/:table", async function(req, res) {
try {
let t = getTable(req.params.table);
let columns = [t.id, ...t.columns];
let pool = await connection;
let request = pool.request();
addInputs(request, columns, req.body);
let values = columns.map(col => "@" + col);
await request.query(`INSERT INTO ${t.name} (${columns.join(",")}) VALUES (${values.join(",")})`);
res.status(201).json({message: "Record added successfully"});
} catch(error) {
errorMessage(res, error);
}
});

// Update Record
app.put("/:table/:id", async function(req, res) {
try {
let t = getTable(req.params.table);
let pool = await connection;
let request = pool.request();
addInputs(request, [t.id], {[t.id]: req.params.id});
addInputs(request, t.columns, req.body);
let fields = t.columns.map(col => col + " = @" + col);
let result = await request.query(`UPDATE ${t.name} SET ${fields.join(",")} WHERE ${t.id} = @${t.id}`);
if (result.rowsAffected[0] === 0) {
throw new Error("Record not found");
}
res.json({message: "Record updated successfully"});
} catch(error) {
errorMessage(res, error);
}
});

// Delete Record
app.delete("/:table/:id", async function(req, res) {
try {
let t = getTable(req.params.table);
let pool = await connection;
let request = pool.request();
addInputs(request, [t.id], {[t.id]: req.params.id});
let result = await request.query(`DELETE FROM ${t.name} WHERE ${t.id} = @${t.id}`);
if (result.rowsAffected[0] === 0) {
throw new Error("Record not found");
}
res.json({message: "Record deleted successfully"});
} catch(error) {
errorMessage(res, error);
}
});

// Start Server
connection.then(function() {
console.log("Database connected successfully");
app.listen(3000, "127.0.0.1", function() {
console.log("Server running successfully");
console.log("Products: http://localhost:3000/products");
console.log("Categories: http://localhost:3000/categories");
console.log("Customers: http://localhost:3000/customers");
console.log("Orders: http://localhost:3000/orders");
console.log("Payments: http://localhost:3000/payments");
console.log("Order Details: http://localhost:3000/orderdetails");
console.log("Best Sellers: http://localhost:3000/reports/bestsellers");
console.log("Website: http://localhost:5173");
});
}).catch(function(error) {
console.log("Database connection failed:", error.message);
});
