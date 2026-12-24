
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

const getProductDetails = async (productId) => {
  const productsCollection = getDB().collection("products");

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const product = await productsCollection.findOne(
    {
      _id: new ObjectId(productId),
      status: "approved",
    },
    {
      projection: {
        title: 1,
        description: 1,
        price: 1,
        category: 1,
        imageUrl: 1,
        sellerId: 1,
        sellerName: 1,
        status: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    }
  );

  if (!product) {
    throw new Error("Product not found.");
  }

  return product;
};

export { getProductDetails };
