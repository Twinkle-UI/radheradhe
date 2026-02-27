import dotenv from "dotenv";
dotenv.config();

import jwt from "jsonwebtoken";
import ExpressError from "./ExpressError.js";

export const createSecretToken = (uid) => {
  if (!uid) {
    throw new ExpressError(400, "User ID is required");
  }
  try {
    return jwt.sign({ uid }, process.env.TOKEN_KEY, { expiresIn: "62d" });
  } catch (error) {
    throw new ExpressError(500, "Error generating token");
  }
};
