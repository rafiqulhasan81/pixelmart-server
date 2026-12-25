
import {
  createReview,
  getProductReviews,
  getMyReviews,
  updateReview,
  deleteReview,
  getAllReviews,
  adminDeleteReview,
  getFeaturedReviews,
} from "./review.service.js";

// নতুন Review তৈরি
export const createReviewController = async (req, res, next) => {
  try {
    const result = await createReview(req.user, req.body);

    res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// একটি Product-এর সব Review
export const getProductReviewsController = async (req, res, next) => {
  try {
    const reviews = await getProductReviews(req.params.productId);

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// Home Page-এর Featured Reviews
export const getFeaturedReviewsController = async (req, res, next) => {
  try {
    const reviews = await getFeaturedReviews();

    res.status(200).json({
      success: true,
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// Logged-in Buyer-এর নিজের Review
export const getMyReviewsController = async (req, res, next) => {
  try {
    const reviews = await getMyReviews(req.user.id);

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// নিজের Review Update
export const updateReviewController = async (req, res, next) => {
  try {
    const result = await updateReview(
      req.user.id,
      req.params.reviewId,
      req.body
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// নিজের Review Delete
export const deleteReviewController = async (req, res, next) => {
  try {
    const result = await deleteReview(
      req.user.id,
      req.params.reviewId
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// Admin-এর সব Review
export const getAllReviewsController = async (req, res, next) => {
  try {
    const reviews = await getAllReviews();

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// Admin Review Delete
export const adminDeleteReviewController = async (req, res, next) => {
  try {
    const result = await adminDeleteReview(req.params.reviewId);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
