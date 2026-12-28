import uploadProductImage from "./uploadProductImage.js";

// Reuse the existing image validation (JPG/JPEG/PNG/WebP, max 5 MB) for
// profile pictures, but return JSON errors instead of letting multer errors
// fall through to Express's default HTML error page.
const uploadAvatar = (req, res, next) => {
  uploadProductImage.single("avatar")(req, res, (error) => {
    if (!error) {
      return next();
    }

    console.error("Avatar Upload Middleware Error:", error);

    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "Profile picture must be 5 MB or smaller.",
      });
    }

    if (
      error.message ===
      "Only JPG, JPEG, PNG and WebP images are allowed."
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message: "Invalid profile picture upload.",
    });
  });
};

export default uploadAvatar;
