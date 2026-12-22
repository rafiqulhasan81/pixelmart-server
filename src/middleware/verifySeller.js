
const verifySeller = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized! Please login first.",
    });
  }

  if (req.user.role !== "seller") {
    return res.status(403).json({
      success: false,
      message: "Forbidden! Seller access required.",
    });
  }

  next();
};

export default verifySeller;
