import { client } from "../config/database.js";

const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token missing",
      });
    }

    const db = client.db();

    console.log("Database:", db.databaseName);

    const sessionCollection = db.collection("session");

    const session = await sessionCollection.findOne({ token });

    console.log("Session found:", !!session);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session not found in database",
      });
    }

    console.log("Session expired:", session.expiresAt < new Date());

    if (session.expiresAt <= new Date()) {
      return res.status(401).json({
        success: false,
        message: "Session expired",
      });
    }

    const user = await db.collection("user").findOne({
      _id: session.userId,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    req.user = user;
    next();

  } catch (error) {
    console.error("Authentication Error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

export default verifyToken;