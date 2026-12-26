
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { fromNodeHeaders } from "better-auth/node";

import { client } from "./database.js";
import env from "./env.js";

const db = client.db();

export const auth = betterAuth({
  // ==========================================
  // Database Configuration
  // ==========================================

  database: mongodbAdapter(db, {
    client,
  }),

  // ==========================================
  // Authentication Configuration
  // ==========================================

  secret: env.BETTER_AUTH_SECRET,

  baseURL: env.BETTER_AUTH_URL,

  // ==========================================
  // Trusted Origins
  // ==========================================

  trustedOrigins: [
    "https://pixelmart-sooty.vercel.app",
    "http://localhost:3000",
  ],

  // ==========================================
  // Email and Password Authentication
  // ==========================================

  emailAndPassword: {
    enabled: true,
  },

  // ==========================================
  // Additional User Fields
  // ==========================================

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "buyer",
        input: false,
      },

      phone: {
        type: "string",
        required: false,
        input: false,
      },

      city: {
        type: "string",
        required: false,
        input: false,
      },

      address: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
});

// ==========================================
// Export
// ==========================================

export { fromNodeHeaders };
