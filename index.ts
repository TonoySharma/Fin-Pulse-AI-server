import express, {Request, Response } from 'express';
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















    
    await client.connect();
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