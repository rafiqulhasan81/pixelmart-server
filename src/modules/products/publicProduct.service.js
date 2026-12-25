
import { getDB } from "../../config/database.js";

const getPublicProducts = async (queryParams = {}) => {
  const productsCollection = getDB().collection("products");

  // Query parameters
  const search = queryParams.search?.trim() || "";
  const category = queryParams.category?.trim() || "";
  const sort = queryParams.sort || "popular";

  const minPrice = queryParams.minPrice
    ? Number(queryParams.minPrice)
    : null;

  const maxPrice = queryParams.maxPrice
    ? Number(queryParams.maxPrice)
    : null;

  const page = Math.max(
    1,
    Number.parseInt(queryParams.page, 10) || 1
  );

  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(queryParams.limit, 10) || 12)
  );

  // Only approved products
  const filter = {
    status: "approved",
  };

  // Search by title or description
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  // Category filter
  if (category) {
    filter.category = category;
  }

  // Price filter
  if (minPrice !== null && Number.isFinite(minPrice)) {
    filter.price = {
      ...filter.price,
      $gte: minPrice,
    };
  }

  if (maxPrice !== null && Number.isFinite(maxPrice)) {
    filter.price = {
      ...filter.price,
      $lte: maxPrice,
    };
  }

  // Sorting
  const sortOptions = {
    popular: { createdAt: -1 },
    recent: { createdAt: -1 },
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    "price-low": { price: 1 },
    "price-high": { price: -1 },
    "best-selling": { createdAt: -1 },
  };

  const sortOption = sortOptions[sort] || sortOptions.popular;

  // Count matching products
  const totalProducts = await productsCollection.countDocuments(filter);

  // Pagination
  const totalPages = Math.ceil(totalProducts / limit);
  const skip = (page - 1) * limit;

  // Fetch public product fields
  const products = await productsCollection
    .find(filter)
    .sort(sortOption)
    .skip(skip)
    .limit(limit)
    .project({
      title: 1,
      description: 1,
      price: 1,
      category: 1,
      imageUrl: 1,
      previewImages: 1,
      sellerId: 1,
      sellerName: 1,
      status: 1,
      createdAt: 1,
      updatedAt: 1,
    })
    .toArray();

  return {
    products,
    pagination: {
      currentPage: page,
      limit,
      totalProducts,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

export { getPublicProducts };
