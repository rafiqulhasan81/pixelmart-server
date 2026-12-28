
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

// Error তৈরি করার helper
const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Rating ও Comment Validation
const validateReview = (rating, comment) => {
  const numericRating = Number(rating);

  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    throw createError("Rating must be between 1 and 5");
  }

  if (typeof comment !== "string" || !comment.trim()) {
    throw createError("Review comment is required");
  }

  if (comment.trim().length > 1000) {
    throw createError("Review comment cannot exceed 1000 characters");
  }

  return {
    rating: numericRating,
    comment: comment.trim(),
  };
};

// Review তৈরি
export const createReview = async (buyer, reviewData) => {
  const { productId, rating, comment } = reviewData;

  if (typeof productId !== "string" || !ObjectId.isValid(productId)) {
    throw createError("Invalid product ID");
  }

  const validatedReview = validateReview(rating, comment);

  const db = getDB();

  // Product খুঁজে বের করা
  const product = await db.collection("products").findOne({
    _id: new ObjectId(productId),
    status: "approved",
  });

  if (!product) {
    throw createError("Product not found or not approved", 404);
  }

  // Seller নিজের Product-এ Review দিতে পারবেন না
  if (String(product.sellerId) === String(buyer.id)) {
    throw createError("You cannot review your own product", 403);
  }

  // Buyer পণ্যটি কিনেছেন এবং Payment সম্পন্ন হয়েছে কি না
  const purchasedOrder = await db.collection("orders").findOne({
    buyerId: buyer.id,
    productId,
    paymentStatus: "paid",
    status: "completed",
  });

  if (!purchasedOrder) {
    throw createError(
      "You can review only products you have purchased",
      403
    );
  }

  // আগে Review দিয়েছেন কি না
  const existingReview = await db.collection("reviews").findOne({
    buyerId: buyer.id,
    productId,
  });

  if (existingReview) {
    throw createError("You have already reviewed this product", 409);
  }

  const newReview = {
    buyerId: buyer.id,
    reviewerName: buyer.name,
    productId,
    productTitle: product.title,
    sellerId: String(product.sellerId),
    rating: validatedReview.rating,
    comment: validatedReview.comment,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  try {
    const result = await db.collection("reviews").insertOne(newReview);

    return {
      message: "Review submitted successfully",
      review: {
        ...newReview,
        _id: result.insertedId,
      },
    };
  } catch (error) {
    // Unique Index Duplicate Error
    if (error.code === 11000) {
      throw createError("You have already reviewed this product", 409);
    }

    throw error;
  }
};

// একটি Product-এর সব Review দেখা
export const getProductReviews = async (productId) => {
  if (typeof productId !== "string" || !ObjectId.isValid(productId)) {
    throw createError("Invalid product ID");
  }

  const db = getDB();

  return db
    .collection("reviews")
    .find({ productId })
    .sort({ createdAt: -1 })
    .toArray();
};

// Buyer-এর নিজের সব Review দেখা
export const getMyReviews = async (buyerId) => {
  const db = getDB();

  return db
    .collection("reviews")
    .find({ buyerId })
    .sort({ createdAt: -1 })
    .toArray();
};

// নিজের Review Update
export const updateReview = async (buyerId, reviewId, reviewData) => {
  if (!ObjectId.isValid(reviewId)) {
    throw createError("Invalid review ID");
  }

  const validatedReview = validateReview(
    reviewData.rating,
    reviewData.comment
  );

  const db = getDB();

  const result = await db.collection("reviews").updateOne(
    {
      _id: new ObjectId(reviewId),
      buyerId,
    },
    {
      $set: {
        rating: validatedReview.rating,
        comment: validatedReview.comment,
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    throw createError(
      "Review not found or you are not allowed to update it",
      404
    );
  }

  return {
    message: "Review updated successfully",
  };
};

// নিজের Review Delete
export const deleteReview = async (buyerId, reviewId) => {
  if (!ObjectId.isValid(reviewId)) {
    throw createError("Invalid review ID");
  }

  const db = getDB();

  const result = await db.collection("reviews").deleteOne({
    _id: new ObjectId(reviewId),
    buyerId,
  });

  if (result.deletedCount === 0) {
    throw createError(
      "Review not found or you are not allowed to delete it",
      404
    );
  }

  return {
    message: "Review deleted successfully",
  };
};

// Admin-এর সব Review দেখা
export const getAllReviews = async () => {
  const db = getDB();

  return db
    .collection("reviews")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
};

// Admin যেকোনো Review Delete করতে পারবেন
export const adminDeleteReview = async (reviewId) => {
  if (!ObjectId.isValid(reviewId)) {
    throw createError("Invalid review ID");
  }

  const db = getDB();

  const result = await db.collection("reviews").deleteOne({
    _id: new ObjectId(reviewId),
  });

  if (result.deletedCount === 0) {
    throw createError("Review not found", 404);
  }

  return {
    message: "Review deleted successfully by admin",
  };
};

// Home Page-এর জন্য সর্বশেষ ৪টি Public Review
export const getFeaturedReviews = async () => {
  const db = getDB();

  const reviews = await db
    .collection("reviews")
    .find(
      {},
      {
        projection: {
          buyerId: 1,
          reviewerName: 1,
          productTitle: 1,
          rating: 1,
          comment: 1,
          createdAt: 1,
        },
      }
    )
    .sort({ createdAt: -1 })
    .limit(4)
    .toArray();

  if (reviews.length === 0) {
    return [];
  }

  // Review cards on the homepage show the buyer's current profile picture.
  const buyerIds = [
    ...new Set(
      reviews
        .map((review) => String(review.buyerId || ""))
        .filter((id) => ObjectId.isValid(id))
    ),
  ].map((id) => new ObjectId(id));

  const buyers =
    buyerIds.length > 0
      ? await db
          .collection("user")
          .find(
            { _id: { $in: buyerIds } },
            { projection: { image: 1 } }
          )
          .toArray()
      : [];

  const avatarMap = new Map(
    buyers.map((buyer) => [
      buyer._id.toString(),
      buyer.image || "",
    ])
  );

  return reviews.map(({ buyerId, ...review }) => ({
    ...review,
    reviewerImage: avatarMap.get(String(buyerId)) || "",
  }));
};
