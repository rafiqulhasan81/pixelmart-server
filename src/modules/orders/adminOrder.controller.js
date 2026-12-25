
import { getAllOrders } from "./adminOrder.service.js";

// Get All Orders for Admin
const getAllOrdersController = async (req, res) => {
  try {
    const {
      search = "",
      paymentStatus = "",
      status = "",
      page = 1,
      limit = 10,
    } = req.query;

    const result = await getAllOrders({
      search,
      paymentStatus,
      status,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Orders retrieved successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Get All Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve orders.",
    });
  }
};

export { getAllOrdersController };
