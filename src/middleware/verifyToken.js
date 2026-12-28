import { createRemoteJWKSet, jwtVerify } from "jose";

import { getDB } from "../config/database.js";
import env from "../config/env.js";

// Better Auth runs in the Next.js frontend and exposes its public signing keys
// at `${FRONTEND_URL}/api/auth/jwks`. Create the verifier once at startup.
const JWKS = createRemoteJWKSet(
  new URL(`${env.FRONTEND_URL}/api/auth/jwks`)
);

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  let payload;

  try {
    ({ payload } = await jwtVerify(token, JWKS));
  } catch (error) {
    console.error("JWT verification failed:", error.code || error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }

  if (!payload.email) {
    return res.status(401).json({
      success: false,
      message: "Invalid token payload",
    });
  }

  try {
    const db = getDB();
    const usersCollection = db.collection("user");
    const now = new Date();

    // A valid JWT only proves identity. Load the latest user from our own
    // database and create the record from the token claims if it is missing.
    const user = await usersCollection.findOneAndUpdate(
      { email: payload.email },
      {
        $setOnInsert: {
          name: payload.name || payload.email.split("@")[0],
          email: payload.email,
          emailVerified: Boolean(payload.emailVerified),
          image: payload.image || null,
          // Never trust the token's role claim. Accounts always start as
          // buyers and can only be promoted by an admin approval flow.
          role: "buyer",
          createdAt: now,
          updatedAt: now,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role || "buyer",
    };

    return next();
  } catch (error) {
    console.error("Authentication Error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

export default verifyToken;
