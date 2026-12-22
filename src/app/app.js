
import express from 'express';
import cors from 'cors';
import { getDB } from '../config/database.js';

const app = express();

// Middleware
app.use(
  cors({
    origin: 'http://localhost:3000',
  })
);

app.use(express.json());

// Home Route
app.get('/', (req, res) => {
  res.send('Hello Mr. Jhanson');
});

// Get All Products
app.get('/products', async (req, res) => {
  try {
    const db = getDB();
    const productsCollection = db.collection('products');

    const products = await productsCollection.find().toArray();

    res.status(200).json({
      message: 'Products retrieved successfully',
      totalProducts: products.length,
      products,
    });
  } catch (error) {
    console.error('Failed to retrieve products:', error);

    res.status(500).json({
      message: 'Failed to retrieve products',
      error: error.message,
    });
  }
});

// Create Product
app.post('/products', async (req, res) => {
  try {
    const productData = req.body;

    const db = getDB();
    const productsCollection = db.collection('products');

    const result = await productsCollection.insertOne(productData);

    res.status(201).json({
      message: 'Product created successfully',
      productId: result.insertedId,
    });
  } catch (error) {
    console.error('Product creation failed:', error);

    res.status(500).json({
      message: 'Failed to create product',
      error: error.message,
    });
  }
});

export default app;
