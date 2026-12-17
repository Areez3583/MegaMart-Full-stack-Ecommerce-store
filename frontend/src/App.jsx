
import { useState, useEffect } from "react";
import "./App.css";
import Admin from "./Admin";
import Reports from "./Reports";
import Register from "./Register";




function App() {

    let [products, setProducts] = useState([]);
    let [customers, setCustomers] = useState([]);
    let [cart, setCart] = useState([]);
    let [search, setSearch] = useState("");
    let [page, setPage] = useState("home");
    let [customerID, setCustomerID] = useState("");
    let [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
    let [placingOrder, setPlacingOrder] = useState(false);

    let url = "http://localhost:3000";

    // Get products from database
    function getProducts() {
        fetch(url + "/products")
            .then(res => {
                if (!res.ok) {
                    throw new Error("Unable to load products");
                }
                return res.json();
            })
            .then(data => setProducts(data))
            .catch(error => alert(error.message));
    }

    // Get products and customers
    useEffect(() => {
        getProducts();

        fetch(url + "/customers")
            .then(res => {
                if (!res.ok) {
                    throw new Error("Unable to load customers");
                }
                return res.json();
            })
            .then(data => setCustomers(data))
            .catch(error => alert(error.message));
    }, []);

    // Add product to cart
    function addToCart(product) {

        let quantity = cart.filter(
            item => item.ProductID === product.ProductID
        ).length;

        if (quantity >= product.Stock) {
            alert("Not enough stock");
            return;
        }

        setCart([...cart, product]);
        alert("Product added to cart");
    }

    // Remove product from cart
    function removeFromCart(index) {
        setCart(cart.filter((item, i) => i !== index));
    }

    // Calculate total price
    let total = 0;

    for (let item of cart) {
        total = total + Number(item.Price);
    }

    // Search products
    let filteredProducts = products.filter(product =>
        product.ProductName.toLowerCase()
            .includes(search.toLowerCase())
    );

    // Place order
    async function checkout() {

        if (customerID === "" || cart.length === 0) {
            alert("Please select a customer and add products");
            return;
        }

        setPlacingOrder(true);

        try {

            let response = await fetch(url + "/checkout", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    UserID: Number(customerID),
                    cart: cart,
                    PaymentMethod: paymentMethod
                })
            });

            let data = await response.json();

            if (response.ok) {
                alert("Order placed! Order ID: " + data.OrderID);

                setCart([]);
                setCustomerID("");
                getProducts();
                setPage("home");
            }
            else {
                alert(data.message);
            }

        }
        catch (error) {
            alert("Error: " + error.message);
        }
        finally {
            setPlacingOrder(false);
        }
    }

    return (
        <div>

            {/* Navigation */}

            <nav>
                <h1>MegaMart</h1>

                <div>
                    <button onClick={() => setPage("home")}>
                        Home
                    </button>

                    <button onClick={() => setPage("cart")}>
                        Cart ({cart.length})
                    </button>
                    <button onClick={() => setPage("admin")}>
                        Admin
                    </button>
                    <button onClick={() => setPage("reports")}>
                           Reports
                    </button>
                    <button onClick={() => setPage("register")}>Register</button>

                </div>
            </nav>

            {/* Home Page */}

            {page === "home" && (
                <div>

                    <div className="hero">
                        <h1>Welcome to MegaMart</h1>
                        <p>Your online shopping store</p>

                        <input
                            type="text"
                            placeholder="Search products"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    <h2 className="heading">Our Products</h2>

                    <div className="products">

                        {filteredProducts.map(product => (

                            <div className="product"
                                key={product.ProductID}>

                                <h3>{product.ProductName}</h3>

                                <p>Price: Rs. {product.Price}</p>

                                <p>Stock: {product.Stock}</p>

                                <button
                                    disabled={product.Stock <= 0}
                                    onClick={() => addToCart(product)}>

                                    Add to Cart

                                </button>

                            </div>
                        ))}

                    </div>

                    {filteredProducts.length === 0 &&
                        <p className="heading">No products found</p>
                    }

                </div>
            )}

            {/* Cart Page */}

            {page === "cart" && (
                <div className="cart">

                    <h2>Shopping Cart</h2>

                    {cart.length === 0 &&
                        <p>Your cart is empty</p>
                    }

                    {cart.map((item, index) => (

                        <div className="cart-item" key={index}>

                            <h3>{item.ProductName}</h3>

                            <p>Rs. {item.Price}</p>

                            <button
                                disabled={placingOrder}
                                onClick={() => removeFromCart(index)}>
                                Remove
                            </button>

                        </div>

                    ))}

                    <h2>Total: Rs. {total}</h2>

                    {/* Checkout Form */}

                    {cart.length > 0 && (

                        <div className="checkout">

                            <h2>Checkout</h2>

                            <label>Select Customer</label>

                            <select
                                value={customerID}
                                onChange={e => setCustomerID(e.target.value)}>

                                <option value="">
                                    Select Customer
                                </option>

                                {customers.map(customer => (

                                    <option
                                        key={customer.UserID}
                                        value={customer.UserID}>

                                        Customer {customer.UserID}
                                        - {customer.City}

                                    </option>

                                ))}

                            </select>

                            <label>Payment Method</label>

                            <select
                                value={paymentMethod}
                                onChange={e => setPaymentMethod(e.target.value)}>

                                <option>Cash on Delivery</option>
                                <option>Card</option>
                                <option>JazzCash</option>
                                <option>EasyPaisa</option>

                            </select>

                            <button
                                disabled={placingOrder}
                                onClick={checkout}>

                                {placingOrder ? "Placing Order..." : "Place Order"}

                            </button>

                        </div>
                    )}

                </div>
            )}
              {page === "admin" && <Admin />}
              {page === "reports" && <Reports />}
              {page === "register" && <Register />} 
            {/* Footer */}

            <footer>
                <p>MegaMart - Online Shopping easier</p>
                
            </footer>

        </div>
    );
}

export default App;
