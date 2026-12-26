
import { ObjectId } from "mongodb";

import {
  createProduct,
  getSellerProducts,
  updateProduct,
  deleteProduct,
  getAllProductsForAdmin,
  approveProduct,
  rejectProduct,
} from "./product.service.js";

import { uploadProductFile } from "./productFile.service.js";
import { uploadProductImages } from "./productImage.service.js";

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidStringArray = (value) => {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string")
  );
};

// ==========================================
// SELLER PRODUCT CONTROLLERS
// ==========================================

// Create Product
const createProductController = async (req, res) => {
  try {
    const {
      title,
      description,
      shortDescription,
      fullDescription,
      price,
      discountPrice,
      category,
      imageUrl,
      previewImages,
      previewUrl,
      features,
      tags,
      fileUrl,
      fileType,
      fileSize,
    } = req.body;

    const numericPrice = Number(price);

    const numericDiscountPrice =
      discountPrice !== undefined &&
      discountPrice !== null &&
      discountPrice !== ""
        ? Number(discountPrice)
        : null;

    const finalDescription =
      fullDescription || description;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof finalDescription !== "string" ||
      !finalDescription.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid product information.",
      });
    }

    if (
      numericDiscountPrice !== null &&
      (
        !Number.isFinite(numericDiscountPrice) ||
        numericDiscountPrice < 0 ||
        numericDiscountPrice > numericPrice
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid discount price.",
      });
    }

    if (
      previewImages !== undefined &&
      !isValidStringArray(previewImages)
    ) {
      return res.status(400).json({
        success: false,
        message: "Preview images must be a list of image URLs.",
      });
    }

    if (
      features !== undefined &&
      !isValidStringArray(features)
    ) {
      return res.status(400).json({
        success: false,
        message: "Features must be a list of text values.",
      });
    }

    if (
      tags !== undefined &&
      !isValidStringArray(tags)
    ) {
      return res.status(400).json({
        success: false,
        message: "Tags must be a list of text values.",
      });
    }

    const product = await createProduct(req.user, {
      title,
      description: description || finalDescription,
      shortDescription,
      fullDescription: finalDescription,
      price: numericPrice,
      discountPrice: numericDiscountPrice,
      category,
      imageUrl,
      previewImages,
      previewUrl,
      features,
      tags,
      fileUrl,
      fileType,
      fileSize,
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
      message: error.message || "Failed to create product.",
    });
  }
};

// Get Seller Products
const getSellerProductsController = async (req, res) => {
  try {
    const products = await getSellerProducts(req.user.id);

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Get Seller Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch seller products.",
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

    const {
      title,
      description,
      shortDescription,
      fullDescription,
      price,
      discountPrice,
      category,
      imageUrl,
      previewImages,
      previewUrl,
      features,
      tags,
    } = req.body;

    const updateData = {};

    const textFields = {
      title,
      description,
      shortDescription,
      fullDescription,
      category,
      imageUrl,
      previewUrl,
    };

    for (const [field, value] of Object.entries(textFields)) {
      if (value !== undefined) {
        if (typeof value !== "string") {
          return res.status(400).json({
            success: false,
            message: `${field} must be text.`,
          });
        }

        if (
          ["title", "description", "category"].includes(field) &&
          !value.trim()
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} cannot be empty.`,
          });
        }

        updateData[field] = value.trim();
      }
    }

    if (price !== undefined) {
      const numericPrice = Number(price);

      if (
        price === null ||
        price === "" ||
        !Number.isFinite(numericPrice) ||
        numericPrice <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Price must be a valid number greater than zero.",
        });
      }

      updateData.price = numericPrice;
    }

    if (discountPrice !== undefined) {
      if (discountPrice === null || discountPrice === "") {
        updateData.discountPrice = null;
      } else {
        const numericDiscountPrice = Number(discountPrice);

        if (
          !Number.isFinite(numericDiscountPrice) ||
          numericDiscountPrice < 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Please provide a valid discount price.",
          });
        }

        updateData.discountPrice = numericDiscountPrice;
      }
    }

    if (
      previewImages !== undefined &&
      !isValidStringArray(previewImages)
    ) {
      return res.status(400).json({
        success: false,
        message: "Preview images must be a list of image URLs.",
      });
    }

    if (previewImages !== undefined) {
      updateData.previewImages = previewImages;
    }

    if (
      features !== undefined &&
      !isValidStringArray(features)
    ) {
      return res.status(400).json({
        success: false,
        message: "Features must be a list of text values.",
      });
    }

    if (features !== undefined) {
      updateData.features = features;
    }

    if (
      tags !== undefined &&
      !isValidStringArray(tags)
    ) {
      return res.status(400).json({
        success: false,
        message: "Tags must be a list of text values.",
      });
    }

    if (tags !== undefined) {
      updateData.tags = tags;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid product information provided.",
      });
    }

    const product = await updateProduct(
      new ObjectId(productId),
      req.user.id,
      updateData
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

    if (
      error.message.includes("price") ||
      error.message.includes("Price")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update product.",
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

    if (error.statusCode === 409) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete product.",
    });
  }
};

// ==========================================
// ADMIN PRODUCT CONTROLLERS
// ==========================================

// Get All Products
const getAllProductsForAdminController = async (req, res) => {
  try {
    const products = await getAllProductsForAdmin();

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Admin Get Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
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

// ==========================================
// IMAGE UPLOAD CONTROLLER
// ==========================================

// Upload Product Images
const uploadProductImagesController = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select product images to upload.",
      });
    }


    console.log("Total received image files:", req.files.length);

console.log(
  "Received image names:",
  req.files.map((file) => file.originalname)
);

    const result = await uploadProductImages(
      req.files,
      req.user.id,
      productId
    );

    return res.status(200).json({
      success: true,
      message: "Product images uploaded successfully.",
      result,
    });
  } catch (error) {
    console.error("Upload Product Images Error:", error);

    const errorMessage =
      error.message || "Failed to upload product images.";

    if (errorMessage.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: errorMessage,
      });
    }

    const validationErrors = [
      "required",
      "Invalid",
      "maximum",
      "Unsupported",
      "MIME",
      "size",
    ];

    const isValidationError = validationErrors.some((message) =>
      errorMessage.includes(message)
    );

    return res.status(isValidationError ? 400 : 500).json({
      success: false,
      message: errorMessage,
    });
  }
};

// ==========================================
// DIGITAL FILE UPLOAD CONTROLLER
// ==========================================

// Upload Product File
const uploadProductFileController = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a file to upload.",
      });
    }

    const result = await uploadProductFile(
      req.file,
      req.user.id,
      productId
    );

    return res.status(200).json({
      success: true,
      message: "Product file uploaded successfully. Waiting for Admin approval.",
      result,
    });
  } catch (error) {
    console.error("Upload Product File Error:", error);

    return res.status(500).json({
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
  uploadProductImagesController,
};
