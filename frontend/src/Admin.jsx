
import { useState, useEffect } from "react";

function Admin() {
let url = "http://localhost:3000";
let tables = {
products: ["ProductID", "ProductName", "Price", "Stock", "CategoryID"],
categories: ["CategoryID", "CategoryName"],
customers: ["UserID", "Address", "City"],
orders: ["OrderID", "UserID", "OrderDate", "Status"],
payments: ["PaymentID", "OrderID", "Amount", "PaymentMethod", "PaymentDate"],
orderdetails: ["OrderID", "ProductID", "Quantity", "UnitPrice"]
};

let [table, setTable] = useState("products");
let [records, setRecords] = useState([]);
let [form, setForm] = useState({});
let [editID, setEditID] = useState(null);
let [search, setSearch] = useState("");
let columns = tables[table];

async function loadData() {
try {
let response = await fetch(url + "/" + table);
let data = await response.json();
if (!response.ok) throw new Error(data.message);
setRecords(data);
} catch(error) {
alert(error.message);
}
}

function clearForm() {
setForm({});
setEditID(null);
}

useEffect(() => {
clearForm();
setSearch("");
setRecords([]);
loadData();
}, [table]);

function handleChange(e) {
setForm({...form, [e.target.name]: e.target.value});
}

function isNumber(col) {
return col.endsWith("ID") ||
["Price", "Stock", "Amount", "Quantity", "UnitPrice"].includes(col);
}

function getID(record) {
if (table === "orderdetails") {
return record.OrderID + "/" + record.ProductID;
}
return record[columns[0]];
}

async function saveRecord(e) {
e.preventDefault();
let method = "POST";
let link = url + "/" + table;
let data = {...form};

if (editID !== null) {
method = "PUT";
link = link + "/" + editID;
}

for (let col of columns) {
if (data[col] === undefined || String(data[col]).trim() === "") {
alert(col + " is required");
return;
}
if (isNumber(col)) {
data[col] = Number(data[col]);
if (!Number.isFinite(data[col]) || data[col] < 0) {
alert("Invalid " + col);
return;
}
if ((col.endsWith("ID") || col === "Quantity") &&
(!Number.isInteger(data[col]) || data[col] <= 0)) {
alert(col + " must be a positive whole number");
return;
}
if (col === "Stock" && !Number.isInteger(data[col])) {
alert("Stock must be a whole number");
return;
}
}
}

try {
let response = await fetch(link, {
method: method,
headers: {"Content-Type": "application/json"},
body: JSON.stringify(data)
});
let result = await response.json();
alert(result.message);
if (response.ok) {
clearForm();
loadData();
}
} catch(error) {
alert(error.message);
}
}

function editRecord(record) {
let data = {...record};
for (let col of columns) {
if (col.endsWith("Date") && data[col]) {
data[col] = String(data[col]).slice(0,10);
}
}
setForm(data);
setEditID(getID(record));
}

async function deleteRecord(record) {
if (!window.confirm("Delete this record?")) return;
try {
let response = await fetch(url + "/" + table + "/" + getID(record), {
method: "DELETE"
});
let data = await response.json();
alert(data.message);
if (response.ok) {
clearForm();
loadData();
}
} catch(error) {
alert(error.message);
}
}

let filteredRecords = records.filter(record =>
Object.values(record).some(value =>
String(value).toLowerCase().includes(search.toLowerCase())
));

return (
<div className="admin">
<h2>Admin Dashboard</h2>
<div className="admin-menu">
{Object.keys(tables).map(name => (
<button key={name} onClick={() => setTable(name)}>
{name.toUpperCase()}
</button>
))}
</div>

<h2>{table.toUpperCase()}</h2>

<form className="admin-form" onSubmit={saveRecord}>
<h3>{editID !== null ? "Update Record" : "Add Record"}</h3>

{columns.map(col => (
<div key={col}>
<label>{col}</label>
<input
name={col}
type={col.endsWith("Date") ? "date" : isNumber(col) ? "number" : "text"}
step={["Price", "Amount", "UnitPrice"].includes(col) ? "0.01" : "1"}
min={isNumber(col) ? 0 : undefined}
value={form[col] ?? ""}
onChange={handleChange}
disabled={editID !== null &&
(col === columns[0] ||
(table === "orderdetails" && col === "ProductID"))}
required
/>
</div>
))}

<button type="submit">
{editID !== null ? "Update" : "Add"}
</button>
<button type="button" onClick={clearForm}>Clear</button>
</form>

<input
className="admin-search"
placeholder="Search records"
value={search}
onChange={e => setSearch(e.target.value)}
/>

<div className="table-container">
<table>
<thead>
<tr>
{columns.map(col => (
<th key={col}>{col}</th>
))}
<th>Actions</th>
</tr>
</thead>

<tbody>
{filteredRecords.map(record => (
<tr key={getID(record)}>
{columns.map(col => (
<td key={col}>
{col.endsWith("Date") && record[col]
? String(record[col]).slice(0,10)
: record[col]}
</td>
))}
<td>
<button onClick={() => editRecord(record)}>Edit</button>
<button className="delete" onClick={() => deleteRecord(record)}>
Delete
</button>
</td>
</tr>
))}
</tbody>
</table>
</div>
{filteredRecords.length === 0 && <p>No records found</p>}
</div>
);
}

export default Admin;
