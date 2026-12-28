
import dotenv from "dotenv";

dotenv.config();

const env = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI,

  // Better Auth runs on the Next.js frontend. The backend verifies its JWTs
  // using the public JWKS exposed at `${FRONTEND_URL}/api/auth/jwks`.
  FRONTEND_URL: (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, ""),

  // Supabase Configuration
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  SUPABASE_BUCKET_NAME: process.env.SUPABASE_BUCKET_NAME,
  SUPABASE_IMAGE_BUCKET_NAME: process.env.SUPABASE_IMAGE_BUCKET_NAME,

  // AI Recommendations (OpenAI-compatible Chat Completions API).
  // Keep these server-side only — never expose them to the frontend.
  AI_API_KEY: process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "",
  AI_API_URL: (
    process.env.AI_API_URL ||
    process.env.OPENAI_BASE_URL ||
    "https://api.openai.com/v1"
  ).replace(/\/+$/, ""),
  AI_MODEL: process.env.AI_MODEL || "gpt-4o-mini",
  AI_TIMEOUT_MS: Math.min(
    60000,
    Math.max(
      5000,
      Number(process.env.AI_TIMEOUT_MS) || 25000
    )
  ),
};

export default env;
