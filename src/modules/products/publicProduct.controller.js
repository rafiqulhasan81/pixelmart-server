
import { getPublicProducts } from "./publicProduct.service.js";

const getPublicProductsController = async (req, res) => {
  try {
    const result = await getPublicProducts(req.query);

    res.status(200).json({
      success: true,
      message: "Public products fetched successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Get Public Products Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch public products.",
    });
  }
};

export { getPublicProductsController };
