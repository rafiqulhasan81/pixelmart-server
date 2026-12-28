
import {
  getFeaturedCreators,
  getCreatorProfile,
} from "./publicCreator.service.js";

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

// Get Public Creator Profile
const getCreatorProfileController = async (req, res) => {
  try {
    const { creatorId } = req.params;

    const creator = await getCreatorProfile(creatorId);

    return res.status(200).json({
      success: true,
      message: "Creator profile retrieved successfully.",
      creator,
    });
  } catch (error) {
    console.error("Get Creator Profile Error:", error);

    const statusCode =
      error.message === "Invalid creator ID."
        ? 400
        : error.message === "Creator not found."
          ? 404
          : 500;

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode === 500
          ? "Failed to retrieve creator profile."
          : error.message,
    });
  }
};

export { getFeaturedCreatorsController, getCreatorProfileController };
