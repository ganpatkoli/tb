const express = require("express");
const { completePayment } = require("../controllers/paymentController");
const { protect } = require("../middleware/authMiddleware");
const {
  stripeWebhook,
  paymentWebhook,
} = require("../controllers/paymentController");

const router = express.Router();

router.post("/complete", protect, completePayment);
// Note: Stripe requires raw request body, so disable default body parser for this route (see app.js example)
router.post(
  "/stripe-webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

router.post(
  "/stripe-webhook",
  express.raw({ type: "application/json" }),
  paymentWebhook
);

module.exports = router;
