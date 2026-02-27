import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const MONGO_URL = process.env.MONGO_URL;

export default async function () {
  console.log(MONGO_URL);
  await mongoose.connect(MONGO_URL);
}
