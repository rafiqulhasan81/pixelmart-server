
import {
  submitSellerApplication,
  getAllSellerApplications,
  approveSellerApplication,
  rejectSellerApplication,
} from "./sellerApplication.service.js";

// Buyer submits a seller application
const submitSellerApplicationController = async (req, res) => {
  try {
    const { experience, reason } = req.body;

    if (
      typeof experience !== "string" ||
      typeof reason !== "string" ||
      !experience.trim() ||
      !reason.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Experience and reason are required.",
      });
    }

    const application = await submitSellerApplication(req.user, {
      experience: experience.trim(),
      reason: reason.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Seller application submitted successfully.",
      application,
    });
  } catch (error) {
    if (error.message.includes("already have a pending")) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Submit Seller Application Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit seller application.",
    });
  }
};

// Admin gets all seller applications
const getAllSellerApplicationsController = async (req, res) => {
  try {
    const applications = await getAllSellerApplications();

    return res.status(200).json({
      success: true,
      totalApplications: applications.length,
      applications,
    });
  } catch (error) {
    console.error("Get Seller Applications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve seller applications.",
    });
  }
};

// Admin approves a seller application
const approveSellerApplicationController = async (req, res) => {
  try {
    const application = await approveSellerApplication(
      req.params.applicationId
    );

    return res.status(200).json({
      success: true,
      message: "Seller application approved successfully.",
      application,
    });
  } catch (error) {
    if (
      error.message.includes("not found") ||
      error.message.includes("role has changed")
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Approve Seller Application Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to approve seller application.",
    });
  }
};

// Admin rejects a seller application
const rejectSellerApplicationController = async (req, res) => {
  try {
    const application = await rejectSellerApplication(
      req.params.applicationId
    );

    return res.status(200).json({
      success: true,
      message: "Seller application rejected successfully.",
      application,
    });
  } catch (error) {
    if (error.message.includes("not found")) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Reject Seller Application Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject seller application.",
    });
  }
};

export {
  submitSellerApplicationController,
  getAllSellerApplicationsController,
  approveSellerApplicationController,
  rejectSellerApplicationController,
};
