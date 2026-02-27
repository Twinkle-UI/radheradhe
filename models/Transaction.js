import mongoose from "mongoose";
const Schema = mongoose.Schema;

const transactionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User" },
  razorpayPaymentId: String,
  razorpaySubscriptionId: String,
  plan: {
    type: String,
    enum: ["pro"],
    required: true,
  },
  amount: Number,
  status: {
    type: String,
    enum: ["pending", "paid"],
    required: true,
  },
  createdAt: { type: Date, default: Date.now },
});

const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;
