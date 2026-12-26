
import { auth, fromNodeHeaders } from "../config/auth.js";

const verifyToken = async (req, res, next) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    console.log(session);

    if (!session || !session.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! veryfied token Please login first.",
      });
    }

    req.user = session.user;

    next();
  } catch (error) {
    console.error("Authentication Error:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired session.",
    });
  }
};

export default verifyToken;
