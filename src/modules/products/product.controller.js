
import { ObjectId } from "mongodb";
import { uploadProductFile } from "./productFile.service.js";

import {
  createProduct,
  getSellerProducts,
  updateProduct,
  deleteProduct,
  getAllProductsForAdmin,
  approveProduct,
  rejectProduct,
} from "./product.service.js";

// ==========================================
// SELLER CONTROLLERS
// ==========================================

// Create Product
const createProductController = async (req, res) => {
  try {
    const { title, description, price, category, imageUrl, fileUrl } =
      req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === undefined ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid title, description, category and price are required.",
      });
    }

    const product = await createProduct(req.user, {
      title,
      description,
      price,
      category,
      imageUrl,
      fileUrl,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully. Waiting for Admin approval.",
      product,
    });
  } catch (error) {
    console.error("Create Product Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create product.",
    });
  }
};

// Get Seller's Products
const getSellerProductsController = async (req, res) => {
  try {
    const products = await getSellerProducts(req.user.id);

    return res.status(200).json({
      success: true,
      totalProducts: products.length,
      products,
    });
  } catch (error) {
    console.error("Get Seller Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve seller products.",
    });
  }
};

// Update Product
const updateProductController = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (
      req.body.price !== undefined &&
      (!Number.isFinite(req.body.price) || req.body.price <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid positive number.",
      });
    }

    const product = await updateProduct(
      new ObjectId(productId),
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Product updated successfully. Waiting for Admin approval.",
      product,
    });
  } catch (error) {
    console.error("Update Product Error:", error);

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update product.",
    });
  }
};

// Delete Product
const deleteProductController = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await deleteProduct(
      new ObjectId(productId),
      req.user.id
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Delete Product Error:", error);

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete product.",
    });
  }
};

// ==========================================
// ADMIN CONTROLLERS
// ==========================================

// Get All Products
const getAllProductsForAdminController = async (req, res) => {
  try {
    const products = await getAllProductsForAdmin();

    return res.status(200).json({
      success: true,
      totalProducts: products.length,
      products,
    });
  } catch (error) {
    console.error("Admin Get Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve products.",
    });
  }
};

// Approve Product
const approveProductController = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await approveProduct(productId);

    return res.status(200).json({
      success: true,
      message: "Product approved successfully.",
      product,
    });
  } catch (error) {
    console.error("Approve Product Error:", error);

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to approve product.",
    });
  }
};

// Reject Product
const rejectProductController = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await rejectProduct(productId);

    return res.status(200).json({
      success: true,
      message: "Product rejected successfully.",
      product,
    });
  } catch (error) {
    console.error("Reject Product Error:", error);

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to reject product.",
    });
  }
};

// Upload Digital Product File

const uploadProductFileController = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a product file.",
      });
    }

    const result = await uploadProductFile(
      req.file,
      req.user.id,
      productId
    );

    return res.status(200).json({
      success: true,
      message: "Product file uploaded successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Upload Product File Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to upload product file.",
    });
  }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================


export {
  createProductController,
  getSellerProductsController,
  updateProductController,
  deleteProductController,
  getAllProductsForAdminController,
  approveProductController,
  rejectProductController,
  uploadProductFileController,
};

