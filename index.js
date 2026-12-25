
import app from "./src/app/app.js";
import connectDB from "./src/config/database.js";

let dbConnectionPromise;

const handler = async (req, res) => {
  try {
    if (!dbConnectionPromise) {
      dbConnectionPromise = connectDB();
    }

    await dbConnectionPromise;

    return app(req, res);
  } catch (error) {
    dbConnectionPromise = null;

    console.error("Backend initialization failed:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export default handler;
