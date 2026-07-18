import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';


dotenv.config();

const app = express();
const client = new MongoClient(process.env.MONGODB_URI as string);

app.use(cors());
app.use(express.json());

app.get('/', (req: Request, res: Response) => {
  res.send('Hello People!');
});


let isConnected = false;

async function connectToMongoDB() {
  if (isConnected) return;

  try {
    const db = client.db("Fin-Agent");
    const featuresCollection = db.collection("all-features");

    //1 all features API
    app.post("/api/all-features", async (req: Request, res: Response) => {
      try {
        const featuresData = req.body;

        const result = await featuresCollection.insertMany(featuresData);

        res.status(201).json({
          success: true,
          message: "features added successfully!",
          data: result,
        });
      } catch (error) {
        console.error("Error inserting features:", error);
        res.status(500).json({
          success: false,
          message: "Failed to add features",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    });
    // search API
    app.get("/api/all-features", async (req: Request, res: Response) => {
      try {
        const {
          page = "1",
          limit = "12",
          search = "",
          category = "",
          minPrice = "",
          maxPrice = "",
          sort = "",
        } = req.query;

        const skip = (Number(page) - 1) * Number(limit);

        const query: any = {};

        // Search
        if (search) {
          query.$or = [
            { title: { $regex: search, $options: "i" } },
          ];
        }

        // Filter by Category
        if (category && category !== "All") {
          query.category = category;
        }

        // Filter by Price
        if (minPrice || maxPrice) {
          query.price = {};

          if (minPrice) {
            query.price.$gte = Number(minPrice);
          }

          if (maxPrice) {
            query.price.$lte = Number(maxPrice);
          }
        }

        // Sorting
        let sortOption: any = { createdAt: -1 };

        switch (sort) {
          case "price-asc":
            sortOption = { price: 1 };
            break;

          case "price-desc":
            sortOption = { price: -1 };
            break;

          case "rating-desc":
            sortOption = { rating: -1 };
            break;

          case "latest":
            sortOption = { createdAt: -1 };
            break;
        }

        const totalfeatures = await featuresCollection.countDocuments(query);

        const features = await featuresCollection
          .find(query)
          .sort(sortOption)
          .skip(skip)
          .limit(Number(limit))
          .toArray();

        res.status(200).json({
          success: true,
          data: features,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            totalfeatures,
            totalPages: Math.ceil(totalfeatures / Number(limit)),
          },
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: "Failed to fetch features",
        });
      }
    });

    //2 details page
    app.get("/api/feature/:id", async (req: Request, res: Response) => {
      try {
        const { id } = req.params;

        if (Array.isArray(id)) {
          return res.status(400).json({
            success: false,
            message: "Invalid features id",
          });
        }

        const query = {
          _id: new ObjectId(id),
        };

        const result = await featuresCollection.findOne(query);

        if (!result) {
          return res.status(404).json({
            success: false,
            message: "features not found",
          });
        }

        res.status(200).json({
          success: true,
          data: result,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: "Failed to fetch features details",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    });

    //3 Features API
    app.get("/api/features", async (req: Request, res: Response) => {
      try {
        const products = await featuresCollection.find().limit(8).toArray();

        res.status(200).json({
          success: true,
          data: products,
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: "Failed to fetch featured features",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    });

    // Add feature API
    app.post("/api/add-features", async (req: Request, res: Response) => {
      try {
        const feature = req.body;

        const result = await featuresCollection.insertOne({
          ...feature,
          createdAt: new Date(),
        });

        res.status(201).json({
          success: true,
          message: "feature added successfully",
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error(error);

        res.status(500).json({
          success: false,
          message: "Failed to add feature",
        });
      }
    });












    // await client.connect();
    isConnected = true;
    console.log("You successfully connected to MongoDB!");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    throw err;
  }
}




if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT;

  app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);
    await connectToMongoDB();
  });
}


export default app;