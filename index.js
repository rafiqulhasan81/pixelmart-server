
import app from "./src/app.js";

export default app;

// import express from 'express';
// import env from './src/config/env.js';

// const app = express();
// const PORT = env.PORT;

// // Middleware
// app.use(express.json());

// // Home Route
// app.get('/', (req, res) => {
//   res.send('Hello Mr. Jhanson');
// });

// app.get('/products', (req, res) => {
//   res.send('Welcome to PixelMart Products API');
// });

// app.post('/products', (req, res) => {
//   const productData = req.body;

//   res.status(201).json({
//     message: 'Product received successfully',
//     product: productData,
//   });
// });

// // Server
// app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
// });