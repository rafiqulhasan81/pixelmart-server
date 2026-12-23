
import {
  getAllUsers,
  updateMyProfile,
} from "./user.service.js";

// Get All Users (Admin)
const getAllUsersController = async (req, res) => {
  try {
    const users = await getAllUsers();

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully.",
      totalUsers: users.length,
      users,
    });
  } catch (error) {
    console.error("Get All Users Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve users.",
    });
  }
};

// Update Own Profile
const updateMyProfileController = async (req, res) => {
  try {
    const { phone, city, address } = req.body;

    if (
      typeof phone !== "string" ||
      typeof city !== "string" ||
      typeof address !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Phone, city and address are required.",
      });
    }

    const profileData = {
      phone: phone.trim(),
      city: city.trim(),
      address: address.trim(),
    };

    if (
      profileData.phone.length > 30 ||
      profileData.city.length > 100 ||
      profileData.address.length > 300
    ) {
      return res.status(400).json({
        success: false,
        message: "Profile information exceeds the allowed length.",
      });
    }

    const updatedProfile = await updateMyProfile(
      req.user.id,
      profileData
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      profile: updatedProfile,
    });
  } catch (error) {
    console.error("Update Profile Error:", error);

    if (error.message === "Invalid user ID.") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message === "User not found.") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};

export {
  getAllUsersController,
  updateMyProfileController,
};
