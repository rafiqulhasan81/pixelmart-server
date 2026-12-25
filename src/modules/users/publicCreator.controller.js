
import { getFeaturedCreators } from "./publicCreator.service.js";

// Get Featured Creators
const getFeaturedCreatorsController = async (req, res) => {
  try {
    const creators = await getFeaturedCreators();

    return res.status(200).json({
      success: true,
      message: "Featured creators retrieved successfully.",
      totalCreators: creators.length,
      creators,
    });
  } catch (error) {
    console.error("Get Featured Creators Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve featured creators.",
    });
  }
};

export { getFeaturedCreatorsController };
