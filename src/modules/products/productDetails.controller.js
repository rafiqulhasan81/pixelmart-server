
import { getProductDetails } from "./productDetails.service.js";

const getProductDetailsController = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await getProductDetails(productId);

    res.status(200).json({
      success: true,
      message: "Product details fetched successfully.",
      product,
    });
  } catch (error) {
    console.error("Get Product Details Error:", error);

    const statusCode =
      error.message === "Invalid product ID." ? 400 :
      error.message === "Product not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message:
        statusCode === 500
          ? "Failed to fetch product details."
          : error.message,
    });
  }
};

export { getProductDetailsController };
