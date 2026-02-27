import express from "express";
const router = express.Router({ mergeParams: true });
import { isLoggedIn } from "../middlewares/isLoggedIn.js";
import { getUploadUrl } from "../config/s3.js";
import Movie from "../models/Movie.js";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import ExpressError from "../utils/ExpressError.js";

const { CLOUDFRONT_DISTRIBUTION_ID } = process.env;

router.post("/upload-urls", async (req, res) => {
  try {
    console.log("sending ... ");

    const { title, description, videoType, thumbnailType } = req.body;

    const movie = await Movie.create({
      title,
      description,
    });

    const videoKey = `movies/${movie._id}/video.mp4`;
    const thumbnailKey = `movies/${movie._id}/thumbnail.jpg`;

    const videoUploadUrl = await getUploadUrl({
      key: videoKey,
      contentType: videoType,
    });

    const thumbnailUploadUrl = await getUploadUrl({
      key: thumbnailKey,
      contentType: thumbnailType,
    });

    res.json({
      movieId: movie._id,
      videoUploadUrl,
      thumbnailUploadUrl,
      videoPath: videoKey,
      thumbnailPath: thumbnailKey,
    });
  } catch (err) {
    console.log(err.message);
    res.json({
      error: err.message,
    });
  }
});

router.get("/allmovies", async (req, res) => {
  const movies = await Movie.find({
    status: "posted",
  }).select("title description thumbnailPath _id");

  res.json(movies);
});

router.get("/:movieId", async (req, res) => {
  const movie = await Movie.findOne({ _id: req.params.movieId });
  const token = req.cookies.token;
  if (!token) {
    return res.json({
      error: "Upgrade to pro to access this movie.",
      title: movie.title,
      description: movie.description,
      thumbnailPath: movie.thumbnailPath,
    });
  }
  const decoded = await jwt.verify(token, process.env.TOKEN_KEY);

  const user = await User.findById(decoded.uid);

  const tier = user?.subscription.subscriptionTier || "free";

  const { _id } = movie;

  if (tier === "free") {
    return res.json({
      error: "Upgrade to pro to access this movie.",
      title: movie.title,
      description: movie.description,
      thumbnailPath: movie.thumbnailPath,
    });
  }

  res.json({
    videoPath: movie.videoPath,
    title: movie.title,
    description: movie.description,
    thumbnailPath: movie.thumbnailPath,
    videoUrl: `https://${CLOUDFRONT_DISTRIBUTION_ID}.cloudfront.net/movies/${_id}/video.mp4`,
  });
});

router.delete("/:movieId", async (req, res) => {
  await Movie.findByIdAndDelete(req.params.movieId);
  res.json({
    message: "movie deleted",
  });
});

router.post("/update/:movieId", async (req, res) => {
  const { title, description } = req.body;
  await Movie.findByIdAndUpdate(
    { _id: req.params.movieId },
    {
      title,
      description,
    },
  );
  res.json({
    message: "movie updated",
  });
});

router.put("/:movieId", async (req, res) => {
  await Movie.findOneAndUpdate(
    { _id: req.params.movieId },
    {
      status: "posted",
      ...req.body,
    },
    { new: true },
  );
  res.json({ message: "Movie status updated to posted" });
});

export default router;
