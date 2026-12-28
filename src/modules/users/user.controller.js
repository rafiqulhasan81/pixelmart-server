
import {
  getAllUsers,
  updateMyProfile,
  updateMyAvatar,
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

// Update Own Profile Picture
const updateMyAvatarController = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Profile picture is required.",
      });
    }

    const updatedAvatar = await updateMyAvatar(req.user.id, req.file);

    return res.status(200).json({
      success: true,
      message: "Profile picture updated successfully.",
      image: updatedAvatar.image,
    });
  } catch (error) {
    console.error("Update Avatar Error:", error);

    const knownErrors = {
      "Invalid user ID.": 400,
      "User not found.": 404,
      "Profile picture is required.": 400,
      "Only JPG, JPEG, PNG and WebP images are allowed.": 400,
      "Invalid image MIME type.": 400,
      "Profile picture must be 5 MB or smaller.": 400,
      "Profile picture upload failed.": 502,
      "Supabase image storage configuration is missing.": 500,
    };

    return res.status(knownErrors[error.message] || 500).json({
      success: false,
      message: knownErrors[error.message]
        ? error.message
        : "Failed to update profile picture.",
    });
  }
};

export {
  getAllUsersController,
  updateMyProfileController,
  updateMyAvatarController,
};
