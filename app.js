import dotenv from "dotenv";
dotenv.config();

import ExpressError from "./utils/ExpressError.js";
import authRouter from "./routes/authRouter.js";
import moviesRouter from "./routes/moviesRouter.js";
import razorpayRouter from "./routes/razorpayRouter.js";
import express from "express";
import cookie_parser from "cookie-parser";
import cors from "cors";
import connectDb from "./config/db.js";

const { FRONTEND_URL } = process.env;
const PORT = process.env.PORT || 8080;

const corsOptions = {
  origin: FRONTEND_URL || "http://localhost:5173",
  optionsSuccessStatus: 200,
  credentials: true,
};

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookie_parser());

app.use(cors(corsOptions));

//connect db
connectDb()
  .then(() => {
    console.log("CONNECTED TO DB");
  })
  .catch((err) => {
    console.log(err);
  });
//routes
app.use("/api/movie", moviesRouter);
app.use("/auth", authRouter);
app.use("/api/subscribe", razorpayRouter);

// error-handler
app.all("*all", (req, res, next) => {
  next(new ExpressError(404, "page not found"));
});

// another error-handling middleware just in case
app.use((err, req, res, next) => {
  const { statusCode = 500, message = "something went wrong" } = err;
  res.status(statusCode).json({ status: false, message });
});

app.listen(PORT, () => {
  console.log("LISTENING TO PORT 8080");
});
