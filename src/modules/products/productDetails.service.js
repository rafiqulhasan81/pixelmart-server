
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
        fileUrl: 0,
      },
    }
  );

  if (!product) {
    throw new Error("Product not found.");
  }

  return product;
};

export { getProductDetails };
