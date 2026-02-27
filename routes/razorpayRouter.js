import express from "express";
import Razorpay from "razorpay";
import User from "../models/User.js";
// import Transaction from "../models/Transaction";
import { isLoggedIn } from "../middlewares/isLoggedIn.js";
import ExpressError from "../utils/ExpressError.js";
import crypto from "crypto";
import Transaction from "../models/Transaction.js";
const router = express.Router();

const RAZORPAY_KEY_ID = process.env.RZP_TEST_API_KEY;
const RAZORPAY_KEY_SECRET = process.env.RZP_TEST_KEY_SECRET;

if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
  throw new Error("Razorpay credentials are not properly configured");
}

const planId = "plan_S7PXrnfZOBDyY8";

// Initialize Razorpay instance
const rzp = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET,
});

// Helper function to create or get customer
async function getOrCreateCustomer(user) {
  console.log(`
    ss ${RAZORPAY_KEY_ID}
    ss ${RAZORPAY_KEY_SECRET}
    `);

  try {
    if (user.razorpayCustomerId) {
      return user.razorpayCustomerId;
    }

    const customer = await rzp.customers.create({
      name: user.username,
      email: user.email,
    });

    await User.findByIdAndUpdate(user._id, {
      razorpayCustomerId: customer.id,
    });

    return customer.id;
  } catch (error) {
    console.error("Error creating/getting customer:", error);
    throw new ExpressError(500, "Failed to create customer");
  }
}

router.post("/create-subscription", isLoggedIn, async (req, res, next) => {
  try {
    // Get or create customer
    await getOrCreateCustomer(req.user);

    // Create subscription
    const subscription = await rzp.subscriptions.create({
      plan_id: planId,
      customer_notify: true,
      total_count: 1,
      quantity: 1,
    });

    const transaction = await Transaction.create({
      userId: req.user._id,
      razorpayPaymentId: null,
      razorpaySubscriptionId: subscription.id,
      plan: "pro",
      amount: 299,
      status: "pending",
      createdAt: new Date(),
    });

    // Update user with subscription ID
    await User.findByIdAndUpdate(req.user._id, {
      razorpaySubscriptionId: subscription.id,
    });

    res.status(201).json({
      subscriptionId: subscription.id,
      username: req.user.username,
      email: req.user.email,
      plan: "pro",
    });
  } catch (error) {
    console.error("Error creating subscription:", error);

    // Handle specific Razorpay errors
    if (error.error && error.error.description) {
      return next(new ExpressError(400, error.error.description));
    }

    // Handle ExpressError instances
    if (error instanceof ExpressError) {
      return next(error);
    }

    // Handle other errors
    next(new ExpressError(500, "Failed to create subscription"));
  }
});

router.post("/create-order", async (req, res) => {
  try {
    const { amount } = req.body;
    // amount is expected in rupees from frontend

    const order = await rzp.orders.create({
      amount: amount * 100, // convert to paise
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
    });

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({
      success: false,
      message: "Order creation failed",
    });
  }
});

router.post("/verify-signature", async (req, res, next) => {
  try {
    const {
      razorpay_payment_id,
      razorpay_subscription_id,
      razorpay_signature,
    } = req.body;

    // Input validation
    if (
      !razorpay_payment_id ||
      !razorpay_subscription_id ||
      !razorpay_signature
    ) {
      throw new ExpressError(
        400,
        "Missing required payment verification parameters",
      );
    }

    // Verify signature
    const isValid = verifySubscriptionSignature(
      razorpay_payment_id,
      razorpay_subscription_id,
      razorpay_signature,
      RAZORPAY_KEY_SECRET,
    );

    if (!isValid) {
      throw new ExpressError(400, "Invalid payment signature");
    }

    // Find and update transaction
    const transaction = await Transaction.findOneAndUpdate(
      { razorpaySubscriptionId: razorpay_subscription_id },
      {
        razorpayPaymentId: razorpay_payment_id,
        status: "paid",
      },
      { new: true },
    );

    if (!transaction) {
      throw new ExpressError(404, "Transaction not found");
    }

    const { userId, plan } = transaction;

    // Update user subscription
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    // console.log(commonPlans[plan]);

    const currentUser = await User.findByIdAndUpdate(userId, {
      "subscription.subscriptionStatus": "active",
      "subscription.subscriptionTier": "pro",
      "subscription.subscriptionType": "monthly",
      "subscription.subscriptionStartDate": startDate,
      "subscription.subscriptionEndDate": endDate,
    });
    res.status(200).json({ message: "Payment verified successfully" });
  } catch (error) {
    console.error("Error verifying payment:", error);

    if (error instanceof ExpressError) {
      return next(error);
    }

    next(new ExpressError(500, "Failed to verify payment"));
  }
});

router.post("/update-user", isLoggedIn, async (req, res) => {
  const { time } = req.body;

  const user = await User.findByIdAndUpdate(
    { _id: req.user._id },
    {
      "subscription.subscriptionTier": "pro",
      "subscription.subscriptionEndDate": time,
    },
  );
  if (!user) {
    throw new ExpressError(404, "User not found");
  }

  await user.save();
  res.status(200).json({ message: "User updated successfully" });
});

// Helper function to verify subscription signature
function verifySubscriptionSignature(
  paymentId,
  subscriptionId,
  razorpaySignature,
  secret,
) {
  try {
    if (!paymentId || !subscriptionId || !razorpaySignature || !secret) {
      return false;
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${paymentId}|${subscriptionId}`)
      .digest("hex");

    return generatedSignature === razorpaySignature;
  } catch (error) {
    console.error("Error verifying signature:", error);
    return false;
  }
}

// Route to cancel a subscription

// Error handling middleware for this router
router.use((error, req, res, next) => {
  console.error("Razorpay router error:", error);

  if (error instanceof ExpressError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default router;
