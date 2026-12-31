
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
//mariam 
const productRoutes = require("./routes/productRoutes");
const userRoutes = require("./routes/userRoutes");
//mariam 

const notFoundMiddleware = require("./middleware/notFoundMiddleware");
const errorMiddleware = require("./middleware/errorMiddleware");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);

// Home Route
app.get("/", (req, res) => {
    res.send("Welcome to Scentora Backend!");
});

// Products API (temporary test data)
//mariam edit 
/* app.get("/api/products", (req, res) => {
    const products = [
        {
            id: 1,
            name: "Rose Elegance",
            brand: "Scentora",
            price: 1500,
            category: "women"
        },
        {
            id: 2,
            name: "Midnight Oud",
            brand: "Scentora",
            price: 2000,
            category: "men"
        },
        {
            id: 3,
            name: "Vanilla Dreams",
            brand: "Scentora",
            price: 1750,
            category: "unisex"
        }
    ];

    res.json(products);
}); */ 

//mariam edit 
app.use("/api/products", productRoutes);
app.use("/api/users", userRoutes);
// 404 Middleware
app.use(notFoundMiddleware);

// Error Handling Middleware
app.use(errorMiddleware);

module.exports = app;
