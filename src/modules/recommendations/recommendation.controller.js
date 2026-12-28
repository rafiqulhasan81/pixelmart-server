
import { getProductRecommendations } from "./recommendation.service.js";

const recommendProductsController = async (req, res) => {
  try {
    const result = await getProductRecommendations(req.body?.query);

    return res.status(200).json({
      success: true,
      message: "Recommendations generated successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Generate Recommendations Error:", error.message);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Unable to generate recommendations right now. Please try again in a moment.",
    });
  }
};

export { recommendProductsController };
