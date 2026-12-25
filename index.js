
import express from "express";
import pixelMartApp from "./src/app/app.js";
import connectDB from "./src/config/database.js";

// Connect MongoDB before serving requests
await connectDB();

// Create Express application
const app = express();

// Mount the complete PixelMart application
app.use(pixelMartApp);

export default app;
