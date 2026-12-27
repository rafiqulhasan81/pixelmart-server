import { client } from "../config/database.js";

const verifyToken = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token required.",
      });
    }

    const token = authorization.split(" ")[1];

    const db = client.db();

    // Find session using token
    const session = await db.collection("session").findOne({
      token,
      expiresAt: { $gt: new Date() },
    });
    
    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session.",
      });
    }

    // Find associated user
    const user = await db.collection("user").findOne({
      _id: session.userId,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found.",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Authentication Error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};

export default verifyToken;