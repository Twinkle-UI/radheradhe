import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  username: {
    type: String,
    required: true,
    trim: true,
  },
  profilePicture: {
    type: String,
    default: null,
  },
  subscription: {
    subscriptionStatus: {
      type: String,
      enum: ["inactive", "active"],
      default: "inactive",
    },
    subscriptionTier: {
      type: String,
      enum: ["free", "pro"],
      default: "free",
    },
    subscriptionType: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    subscriptionEndDate: {
      type: Date,
      default: null,
    },
    subscriptionStartDate: {
      type: Date,
      default: null,
    },
  },
  razorpayCustomerId: String,
  razorpaySubscriptionId: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  verified_email: {
    type: Boolean,
    default: false,
  },
});

const User = mongoose.model("User", UserSchema);

export default User;
