import mongoose from "mongoose";

const movieSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },

  description: {
    type: String,
    required: true,
    trim: true,
  },

  thumbnailPath: {
    type: String,
    default: "",
  },

  videoPath: {
    type: String,
    default: "", // CloudFront / S3 signed URL or stored path
  },

  duration: {
    type: Number,
    required: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },

  status: {
    type: String,
    enum: ["pending", "posted", "failed"],
    default: "pending",
  },
});

const Movie = mongoose.model("Movie", movieSchema);

export default Movie;
