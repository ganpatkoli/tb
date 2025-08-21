const mongoose = require("mongoose");
const bookingSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },
    paymentRef: String,
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    qrCodeData: String, // Unique QR string (not image, just the code content)
    qrCodeExpiresAt: Date, // QR ki expiry time (usually trip start time)
    qrCodeVerified: { type: Boolean, default: false },
    seatsBooked: { type: Number, default: 1 },
    pricePaid: Number,
    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "cancelled"],
      default: "pending",
    },
    bookingDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["active", "cancelled", "completed"],
      default: "active",
    },
  },
  { timestamps: true }
);
module.exports = mongoose.model("Booking", bookingSchema);
