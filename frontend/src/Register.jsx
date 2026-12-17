
import {useState} from "react";

function Register() {
let [form, setForm] = useState({});
let fields = ["FirstName", "LastName", "Email", "Address", "City"];

async function register(e) {
e.preventDefault();
try {
let response = await fetch("http://localhost:3000/register", {
method: "POST",
headers: {"Content-Type": "application/json"},
body: JSON.stringify(form)
});
let data = await response.json();
alert(data.message);
if (response.ok) {
setForm({});
}
} catch(error) {
alert(error.message);
}
}

return (
<div className="admin">
<h2>Customer Registration</h2>
<form className="admin-form" onSubmit={register}>
{fields.map(field => (
<div key={field}>
<label>{field}</label>
<input
type={field === "Email" ? "email" : "text"}
value={form[field] || ""}
onChange={e => setForm({...form, [field]: e.target.value})}
required
/>
</div>
))}
<button type="submit">Register</button>
</form>
</div>
);
}

export default Register;
